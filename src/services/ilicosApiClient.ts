import {
  buildApiEndpointUrl,
  ChangePasswordResponse,
  LoginResponse,
  normalizeServerBaseUrl,
  PingResponse,
  ResidentDataResponse,
  ServerCommunityMessage,
  SipProfileBundle,
  UnlockResponse,
} from '../models/ilicosModels';
import { StorageService } from './storageService';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; unauthorized: true; message: string; code?: string }
  | {
      ok: false;
      unauthorized: false;
      message: string;
      code?: string;
      httpStatus?: number;
      billingStatus?: string;
    };

interface RawErrorBody {
  success?: boolean;
  error?: string;
  code?: string;
  message?: string;
  billingStatus?: string;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit & { skipAuth?: boolean; timeoutMs?: number } = {}
): Promise<Response> {
  const { skipAuth = false, timeoutMs = 15000, headers, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const mergedHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (!skipAuth) {
    const token = StorageService.getAuthTokenSync();
    if (token) {
      mergedHeaders.Authorization = `Bearer ${token}`;
    }
  }

  try {
    return await fetch(url, {
      ...rest,
      headers: mergedHeaders,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function safeParseJson<T>(response: Response): Promise<T | null> {
  try {
    const text = await response.text();
    if (!text || !text.trim()) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function buildUnauthorized<T>(errBody: RawErrorBody | null): ApiResult<T> {
  const code = errBody?.code;
  const message =
    code === 'SESSION_REPLACED'
      ? 'Vous avez été déconnecté car ce compte a été connecté sur un autre téléphone ou fermé par la gestion.'
      : errBody?.message?.trim() || 'Session expirée. Veuillez vous reconnecter.';
  return {
    ok: false,
    unauthorized: true,
    message,
    code,
  };
}

function appendCacheBuster(url: string): string {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}_ts=${Date.now()}`;
}

export const IlicosApiClient = {
  async pingServer(
    rawInputUrl: string
  ): Promise<ApiResult<{ normalizedUrl: string; ping: PingResponse }>> {
    const normalized = normalizeServerBaseUrl(rawInputUrl);
    if (!normalized) {
      return {
        ok: false,
        unauthorized: false,
        message: 'Adresse du serveur invalide. Exemple : https://ilicos.ai.studio',
      };
    }

    const targetUrl = buildApiEndpointUrl(normalized, 'api/mobile/ping');
    try {
      const response = await fetchWithTimeout(targetUrl, {
        method: 'GET',
        skipAuth: true,
        timeoutMs: 12000,
      });
      if (response.status !== 200) {
        return {
          ok: false,
          unauthorized: false,
          message: `Le serveur a répondu avec le code HTTP ${response.status}.`,
          httpStatus: response.status,
        };
      }
      const body = await safeParseJson<PingResponse>(response);
      if (!body || !body.ok || body.service !== 'ilicosCloud') {
        return {
          ok: false,
          unauthorized: false,
          message: "Ce serveur n'est pas une instance ilicosCloud valide.",
          httpStatus: response.status,
        };
      }
      return { ok: true, data: { normalizedUrl: normalized, ping: body } };
    } catch (e) {
      const detail = e instanceof Error ? e.message : 'erreur réseau';
      return {
        ok: false,
        unauthorized: false,
        message: `Impossible de joindre le serveur ilicosCloud (${detail}). Vérifiez l'adresse et votre connexion.`,
      };
    }
  },

  async login(username: string, password: string): Promise<ApiResult<LoginResponse>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return {
        ok: false,
        unauthorized: false,
        message: 'Aucun serveur ilicosCloud configuré.',
      };
    }

    const deviceId = await StorageService.getOrCreateDeviceId();
    const deviceName = StorageService.getDeviceName();
    const targetUrl = buildApiEndpointUrl(baseUrl, 'api/mobile/login');

    try {
      const response = await fetchWithTimeout(targetUrl, {
        method: 'POST',
        skipAuth: true,
        timeoutMs: 15000,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          deviceId,
          deviceName,
          includeBootstrap: true,
        }),
      });

      const body = await safeParseJson<LoginResponse>(response);
      if (response.ok) {
        if (body && body.success && body.token) {
          return { ok: true, data: body };
        }
        return {
          ok: false,
          unauthorized: false,
          message: body?.message || body?.error || 'Réponse de connexion invalide.',
        };
      }

      const code = body?.code;
      let msg = body?.message || body?.error || `Échec de connexion (HTTP ${response.status}).`;
      if (response.status === 429) {
        msg = 'Trop de tentatives échouées. Veuillez patienter 15 minutes avant de réessayer.';
      } else if (response.status === 401 || code === 'INVALID_CREDENTIALS') {
        msg = 'Identifiant ou mot de passe incorrect.';
      } else if (code === 'ACCOUNT_DISABLED') {
        msg = "Votre compte résident est désactivé. Contactez le gestionnaire de l'immeuble.";
      } else if (code === 'ACCOUNT_SUSPENDED_OVERDUE') {
        msg = 'L’abonnement de votre résidence est temporairement suspendu.';
      } else if (code === 'RESIDENT_ACCOUNT_REQUIRED') {
        msg =
          'Veuillez vous connecter avec un compte résident (les comptes gestionnaire/admin ne sont pas autorisés ici).';
      }

      return {
        ok: false,
        unauthorized: false,
        message: msg,
        code,
        httpStatus: response.status,
        billingStatus: body?.billingStatus,
      };
    } catch {
      return {
        ok: false,
        unauthorized: false,
        message: "Serveur injoignable. Vérifiez votre connexion Internet et l'URL du serveur.",
      };
    }
  },

  async logout(): Promise<void> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    const token = StorageService.getAuthTokenSync();
    if (!baseUrl || !token) return;
    const targetUrl = buildApiEndpointUrl(baseUrl, 'api/mobile/logout');
    try {
      await fetchWithTimeout(targetUrl, { method: 'POST', timeoutMs: 8000 });
    } catch {
      // Ignore network errors on logout
    }
  },

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<ApiResult<ChangePasswordResponse>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }

    const targetUrl = buildApiEndpointUrl(baseUrl, 'api/mobile/change-password');
    try {
      const response = await fetchWithTimeout(targetUrl, {
        method: 'POST',
        timeoutMs: 15000,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const body = await safeParseJson<ChangePasswordResponse>(response);
      if (response.status === 401) {
        return buildUnauthorized(body);
      }
      if (response.ok) {
        if (body && body.success) {
          return { ok: true, data: body };
        }
        return {
          ok: false,
          unauthorized: false,
          message: body?.message || body?.error || 'Impossible de modifier le mot de passe.',
          code: body?.code,
          httpStatus: response.status,
        };
      }
      const code = body?.code;
      let friendlyMsg =
        body?.message || body?.error || `Échec du changement de mot de passe (HTTP ${response.status}).`;
      if (code === 'INVALID_CURRENT_PASSWORD') {
        friendlyMsg = 'Le mot de passe actuel est incorrect.';
      } else if (code === 'INVALID_NEW_PASSWORD') {
        friendlyMsg = 'Le nouveau mot de passe doit contenir au moins 4 caractères.';
      }
      return {
        ok: false,
        unauthorized: false,
        message: friendlyMsg,
        code,
        httpStatus: response.status,
      };
    } catch {
      return {
        ok: false,
        unauthorized: false,
        message: 'Impossible de contacter le serveur. Vérifiez votre connexion.',
      };
    }
  },

  async fetchResidentData(): Promise<ApiResult<ResidentDataResponse>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }

    const targetUrl = buildApiEndpointUrl(baseUrl, 'api/mobile/resident-data');
    try {
      const response = await fetchWithTimeout(targetUrl, { method: 'GET', timeoutMs: 20000 });
      const body = await safeParseJson<ResidentDataResponse & RawErrorBody>(response);
      if (response.status === 401) {
        return buildUnauthorized(body);
      }
      if (!response.ok) {
        return {
          ok: false,
          unauthorized: false,
          message:
            body?.message ||
            body?.error ||
            `Impossible de synchroniser les données (HTTP ${response.status}).`,
          code: body?.code,
          httpStatus: response.status,
        };
      }
      if (!body) {
        return { ok: false, unauthorized: false, message: 'Réponse serveur vide.' };
      }
      return { ok: true, data: body };
    } catch {
      return {
        ok: false,
        unauthorized: false,
        message: 'Synchronisation impossible : serveur hors ligne ou réseau indisponible.',
      };
    }
  },

  async fetchSipProfile(): Promise<ApiResult<SipProfileBundle>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }

    const targetUrl = buildApiEndpointUrl(baseUrl, 'api/mobile/sip-profile');
    try {
      const response = await fetchWithTimeout(targetUrl, { method: 'GET', timeoutMs: 15000 });
      const body = await safeParseJson<
        SipProfileBundle & { sipProfile?: SipProfileBundle } & RawErrorBody
      >(response);
      if (response.status === 401) {
        return buildUnauthorized(body);
      }
      if (!response.ok) {
        return {
          ok: false,
          unauthorized: false,
          message:
            body?.message ||
            body?.error ||
            `Impossible de récupérer le profil SIP/RTSP (HTTP ${response.status}).`,
          code: body?.code,
          httpStatus: response.status,
        };
      }
      if (!body) {
        return { ok: false, unauthorized: false, message: 'Réponse profil SIP/RTSP vide.' };
      }
      return { ok: true, data: body.sipProfile ?? body };
    } catch {
      return {
        ok: false,
        unauthorized: false,
        message: 'Profil SIP/RTSP inaccessible : serveur hors ligne.',
      };
    }
  },

  async unlockDevice(params: {
    deviceId: number;
    action: string;
    relayNum?: number;
    floor?: string;
  }): Promise<ApiResult<UnlockResponse>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }

    const targetUrl = buildApiEndpointUrl(
      baseUrl,
      `api/mobile/devices/${params.deviceId}/unlock`
    );
    try {
      const response = await fetchWithTimeout(targetUrl, {
        method: 'POST',
        timeoutMs: 15000,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: params.action,
          relayNum: params.relayNum ?? null,
          floor: params.floor ?? null,
        }),
      });
      const body = await safeParseJson<UnlockResponse>(response);
      if (response.status === 401) {
        return buildUnauthorized(body);
      }
      if (response.ok) {
        if (body && body.success) {
          return { ok: true, data: body };
        }
        return {
          ok: false,
          unauthorized: false,
          message: body?.message || body?.error || 'Échec de la commande.',
        };
      }

      const code = body?.code;
      let friendlyMessage = body?.message || body?.error || `Commande refusée (HTTP ${response.status}).`;
      if (code === 'PAYMENT_OVERDUE') {
        friendlyMessage =
          'Accès verrouillé : paiement en retard. Réglez votre facture pour réactiver le déverrouillage.';
      } else if (code === 'FLOOR_ACCESS_DENIED') {
        friendlyMessage = 'Accès refusé à cet étage pour votre appartement.';
      } else if (code === 'ACCESS_DENIED') {
        friendlyMessage = "Vous n'avez pas l'autorisation d'actionner cet équipement.";
      }

      return {
        ok: false,
        unauthorized: false,
        message: friendlyMessage,
        code,
        httpStatus: response.status,
      };
    } catch {
      return {
        ok: false,
        unauthorized: false,
        message: "Impossible d'envoyer la commande : serveur injoignable.",
      };
    }
  },

  async fetchCommunityMessages(): Promise<ApiResult<ServerCommunityMessage[]>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }

    const targetUrl = buildApiEndpointUrl(baseUrl, 'api/mobile/messages');
    try {
      const response = await fetchWithTimeout(targetUrl, { method: 'GET', timeoutMs: 15000 });
      const body = await safeParseJson<
        {
          messages?: ServerCommunityMessage[];
          communityMessages?: ServerCommunityMessage[];
        } & RawErrorBody
      >(response);
      if (response.status === 401) {
        return buildUnauthorized(body);
      }
      if (!response.ok) {
        return {
          ok: false,
          unauthorized: false,
          message:
            body?.message ||
            body?.error ||
            `Impossible de charger les messages (HTTP ${response.status}).`,
          code: body?.code,
          httpStatus: response.status,
        };
      }
      const list = body?.messages ?? body?.communityMessages ?? [];
      return { ok: true, data: list };
    } catch {
      return {
        ok: false,
        unauthorized: false,
        message: 'Impossible de charger les messages : serveur injoignable.',
      };
    }
  },

  async markMessageRead(messageId: number): Promise<ApiResult<void>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }
    const targetUrl = buildApiEndpointUrl(baseUrl, `api/mobile/messages/${messageId}/read`);
    try {
      const response = await fetchWithTimeout(targetUrl, { method: 'POST', timeoutMs: 10000 });
      const body = await safeParseJson<RawErrorBody>(response);
      if (response.status === 401) return buildUnauthorized(body);
      if (response.ok) return { ok: true, data: undefined };
      return {
        ok: false,
        unauthorized: false,
        message: body?.message || body?.error || `Erreur serveur (HTTP ${response.status}).`,
        code: body?.code,
        httpStatus: response.status,
      };
    } catch {
      return { ok: false, unauthorized: false, message: 'Serveur injoignable.' };
    }
  },

  async markAllMessagesRead(): Promise<ApiResult<void>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }
    const targetUrl = buildApiEndpointUrl(baseUrl, 'api/mobile/messages/read-all');
    try {
      const response = await fetchWithTimeout(targetUrl, { method: 'POST', timeoutMs: 10000 });
      const body = await safeParseJson<RawErrorBody>(response);
      if (response.status === 401) return buildUnauthorized(body);
      if (response.ok) return { ok: true, data: undefined };
      return {
        ok: false,
        unauthorized: false,
        message: body?.message || body?.error || `Erreur serveur (HTTP ${response.status}).`,
        code: body?.code,
        httpStatus: response.status,
      };
    } catch {
      return { ok: false, unauthorized: false, message: 'Serveur injoignable.' };
    }
  },

  async deleteCommunityMessage(messageId: number): Promise<ApiResult<void>> {
    const baseUrl = StorageService.getServerBaseUrlSync();
    if (!baseUrl) {
      return { ok: false, unauthorized: false, message: 'Aucun serveur ilicosCloud configuré.' };
    }
    const targetUrl = buildApiEndpointUrl(baseUrl, `api/mobile/messages/${messageId}`);
    try {
      const response = await fetchWithTimeout(targetUrl, { method: 'DELETE', timeoutMs: 10000 });
      const body = await safeParseJson<RawErrorBody>(response);
      if (response.status === 401) return buildUnauthorized(body);
      if (response.ok) return { ok: true, data: undefined };
      let msg = body?.message || body?.error || `Suppression impossible (HTTP ${response.status}).`;
      if (response.status === 403) msg = 'Vous ne pouvez supprimer que vos propres messages.';
      if (response.status === 404) msg = "Ce message n'existe plus sur le serveur.";
      return {
        ok: false,
        unauthorized: false,
        message: msg,
        code: body?.code,
        httpStatus: response.status,
      };
    } catch {
      return {
        ok: false,
        unauthorized: false,
        message: 'Suppression impossible : serveur injoignable.',
      };
    }
  },

  async fetchSnapshotDataUri(
    snapshotUrl: string
  ): Promise<{ ok: true; dataUri: string } | { ok: false; message: string }> {
    const cleanUrl = snapshotUrl.trim();
    if (!cleanUrl) {
      return { ok: false, message: 'Capture instantanée indisponible pour cette caméra.' };
    }

    const serverBase = StorageService.getServerBaseUrlSync();
    let resolvedUrl: string;
    if (/^https?:\/\//i.test(cleanUrl)) {
      resolvedUrl = cleanUrl;
    } else if (serverBase) {
      resolvedUrl = buildApiEndpointUrl(serverBase, cleanUrl);
    } else {
      return { ok: false, message: 'URL de capture invalide.' };
    }

    const isSameServer = Boolean(
      serverBase && resolvedUrl.toLowerCase().startsWith(serverBase.toLowerCase())
    );

    try {
      const response = await fetchWithTimeout(appendCacheBuster(resolvedUrl), {
        method: 'GET',
        skipAuth: !isSameServer,
        timeoutMs: 8000,
        headers: {
          Accept: 'image/*',
        },
      });
      if (!response.ok) {
        return { ok: false, message: `Capture refusée (HTTP ${response.status})` };
      }
      const blob = await response.blob();
      if (!blob || blob.size === 0) {
        return { ok: false, message: 'Image vide reçue' };
      }

      const dataUri = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error("Format d'image non pris en charge"));
          }
        };
        reader.onerror = () => reject(new Error("Impossible de lire l'image reçue"));
        reader.readAsDataURL(blob);
      });

      return { ok: true, dataUri };
    } catch (e) {
      const detail = e instanceof Error ? e.message : 'erreur réseau';
      return { ok: false, message: `Capture impossible : ${detail}` };
    }
  },
};
