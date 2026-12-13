import { formatDate, formatDateTime, parseIsoTimestampMillis } from '../utils/dateFormat';

export const DEFAULT_SERVER_INPUT = 'https://ilicos.ai.studio';

export type AuthDestination = 'LOADING' | 'SERVER_SETUP' | 'LOGIN' | 'MAIN';
export type MainTab = 'HOME' | 'PAYMENTS' | 'MESSAGES';
export type HomeSection = 'VIDEO_CALLS' | 'OPEN_DOOR' | 'CALL_ELEVATOR';
export type LogType = 'DOOR_OPEN' | 'ELEVATOR_CALL' | 'VIDEO_CALL' | 'SYSTEM';
export type MessageSenderRole = 'SYNDIC' | 'SECURITY' | 'NEIGHBOR' | 'RESIDENT';
export type MessageCategory = 'ANNOUNCEMENT' | 'MAINTENANCE' | 'SECURITY' | 'NEIGHBORHOOD';

export interface AccessLog {
  id: string;
  timestamp: number;
  title: string;
  description: string;
  type: LogType;
  isSuccess: boolean;
}

export interface CommunityMessage {
  id: number;
  senderName: string;
  senderRole: MessageSenderRole;
  category: MessageCategory;
  subject: string;
  body: string;
  timestamp: number;
  isRead: boolean;
  isPinned: boolean;
  isFromMe: boolean;
}

export interface PingResponse {
  ok: boolean;
  service?: string;
  apiVersion?: string;
  serverTime?: string;
  basePrefix?: string;
  baseUrl?: string;
}

export interface LoginUser {
  role?: string;
  id?: number;
  name?: string;
  email?: string;
  buildingId?: number;
  section?: string;
  apartment?: string;
  isFamilyMember?: boolean;
  relation?: string;
  primaryResidentName?: string;
  mustChangePassword?: boolean;
}

export interface LoginResponse {
  success: boolean;
  token?: string;
  expiresInMs?: number;
  user?: LoginUser;
  billingGraceNotice?: unknown;
  residentData?: ResidentDataResponse;
  error?: string;
  code?: string;
  message?: string;
  billingStatus?: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  mustChangePassword?: boolean;
  message?: string;
  error?: string;
  code?: string;
}

export interface ServerNfcConfig {
  granted?: boolean;
  enabled?: boolean;
  allowed?: boolean;
  hasAccess?: boolean;
  nfcCode?: string;
  code?: string;
  cardCode?: string;
  hexCode?: string;
}

export interface FamilyMemberInfo {
  id?: number;
  email?: string;
  relation?: string;
  name?: string;
  displayName?: string;
  active?: boolean;
  mustChangePassword?: boolean;
}

export interface ResidentProfile {
  id?: number;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  buildingId?: number;
  section?: string;
  apartment?: string;
  preferredLang?: string;
  active?: boolean;
  isFamilyMember?: boolean;
  relation?: string;
  primaryResidentName?: string;
  mustChangePassword?: boolean;
  familyMember?: FamilyMemberInfo;
  nfcGranted?: boolean;
  nfcEnabled?: boolean;
  hasNfcAccess?: boolean;
  nfcAllowed?: boolean;
  nfcCode?: string;
  nfcCardCode?: string;
  nfcHexCode?: string;
  isPaymentOverdue?: boolean;
  billingGraceNotice?: unknown;
}

export interface BuildingInfo {
  id?: number;
  name?: string;
  address?: string;
  totalParkingSpots?: number;
}

export interface ServerDevice {
  id: number;
  name: string;
  type?: string;
  model?: string;
  buildingId?: number;
  buildingSection?: string;
  floorNumber?: string;
  facility?: string;
  elevator?: string;
  parkingRole?: string;
  status?: string;
  lastSeen?: string;
  latency?: number;
  relayNum?: number;
  isElevator?: boolean;
  allowedFloors?: string[];
  relayActions?: string[];
  canUnlock?: boolean;
  lockReason?: string;
  sipExtension?: string;
  isIntercom?: boolean;
  directIp?: string;
  lanIp?: string;
  wanIp?: string;
  preferredIpType?: string;
  sipPort?: number;
  directSipUri?: string;
  rtspPort?: number;
  rtspMainPath?: string;
  rtspSubPath?: string;
  rtspUsername?: string;
  rtspPassword?: string;
  rtspMainUrl?: string;
  rtspSubUrl?: string;
  snapshotUrl?: string;
}

export interface ServerInvoice {
  id: number;
  invoiceNumber?: string;
  amount: number;
  currency?: string;
  type?: string;
  status?: string;
  dueDate?: string;
  paidDate?: string;
  method?: string;
  reference?: string;
  note?: string;
  periodStart?: string;
  periodEnd?: string;
  createdAt?: string;
}

export interface PaymentSummary {
  totalCount?: number;
  paidCount?: number;
  pendingCount?: number;
  lateCount?: number;
  disputedCount?: number;
  totalPaid?: number;
  totalPending?: number;
  totalOverdue?: number;
  overdueCount?: number;
  isOverdue?: boolean;
  currency?: string;
  nextDueInvoice?: ServerInvoice;
}

export interface PaymentsBundle {
  summary?: PaymentSummary;
  history?: ServerInvoice[];
}

export interface SipServerConfig {
  id?: number;
  name?: string;
  engineType?: string;
  domain?: string;
  host?: string;
  port?: number;
  transport?: string;
  dtmfUnlockCode?: string;
}

export interface SipAccountConfig {
  extension?: string;
  authUsername?: string;
  password?: string;
  displayName?: string;
  sipUri?: string;
}

export interface RtspCamera {
  deviceId: number;
  name: string;
  model?: string;
  type?: string;
  buildingSection?: string;
  facility?: string;
  ip?: string;
  lanIp?: string;
  wanIp?: string;
  preferredIpType?: string;
  sipPort?: number;
  directSipUri?: string;
  sipExtension?: string;
  rtspPort?: number;
  rtspMainPath?: string;
  rtspSubPath?: string;
  rtspUsername?: string;
  rtspPassword?: string;
  rtspMainUrl?: string;
  rtspSubUrl?: string;
  snapshotUrl?: string;
}

export interface SipDirectoryEntry {
  extension: string;
  displayName?: string;
  ownerType?: string;
}

export interface SipProfileBundle {
  available?: boolean;
  directCallAvailable?: boolean;
  mode?: string;
  reason?: string;
  server?: SipServerConfig;
  account?: SipAccountConfig;
  rtspCameras?: RtspCamera[];
  directory?: SipDirectoryEntry[];
}

export interface ServerCommunityMessage {
  id: number;
  buildingId?: number;
  senderName?: string;
  senderRole?: string;
  category?: string;
  subject?: string;
  body?: string;
  timestamp?: number;
  createdAt?: string;
  isPinned?: boolean;
  isRead?: boolean;
  isFromMe?: boolean;
}

export interface ResidentDataResponse {
  success?: boolean;
  generatedAt?: string;
  resident?: ResidentProfile;
  building?: BuildingInfo;
  devices?: ServerDevice[];
  payments?: PaymentsBundle;
  sipProfile?: SipProfileBundle;
  communityMessages?: ServerCommunityMessage[];
  messages?: ServerCommunityMessage[];
  nfc?: ServerNfcConfig;
  nfcAccess?: ServerNfcConfig;
  nfcConfig?: ServerNfcConfig;
}

export interface UnlockResponse {
  success: boolean;
  simulated?: boolean;
  deviceId?: number;
  deviceName?: string;
  action?: string;
  floor?: string;
  message?: string;
  error?: string;
  code?: string;
}

const BRAND_AND_MODEL_REGEX = /\b(?:akuvox|ec33|r28a?|r29c?|r20[abk]?|e12|e16|e18|x912|x915|s539|c313|c315|c319|it88|a0[1-8])\b/gi;

export function stripDeviceBrandAndModel(raw: string | undefined | null, fallback: string): string {
  const cleaned = (raw ?? '')
    .replace(BRAND_AND_MODEL_REGEX, '')
    .replace(/\s*[•\-/|]+\s*$/g, '')
    .replace(/^\s*[•\-/|]+\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || fallback;
}

export function normalizeServerBaseUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const withScheme =
    /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (!parsed.hostname) return null;
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

    const cleanSegments = parsed.pathname
      .split('/')
      .filter((s) => s.length > 0);
    const portSuffix =
      !parsed.port ||
      (parsed.protocol === 'http:' && parsed.port === '80') ||
      (parsed.protocol === 'https:' && parsed.port === '443')
        ? ''
        : `:${parsed.port}`;
    const pathSuffix = cleanSegments.length === 0 ? '' : `/${cleanSegments.join('/')}`;
    return `${parsed.protocol}//${parsed.hostname}${portSuffix}${pathSuffix}`;
  } catch {
    return null;
  }
}

export function buildApiEndpointUrl(baseUrl: string, relativePath: string): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  const cleanPath = relativePath.trim().replace(/^\/+/, '');
  return `${cleanBase}/${cleanPath}`;
}

export function extractBillingNoticeText(element: unknown): string | null {
  if (element === null || element === undefined) return null;
  if (typeof element === 'string') {
    return element.trim() ? element : null;
  }
  if (typeof element === 'object') {
    const obj = element as Record<string, unknown>;
    const rawUntil =
      typeof obj.tempAccessUntil === 'string' && obj.tempAccessUntil.trim()
        ? obj.tempAccessUntil
        : null;
    const formattedUntil = rawUntil ? formatDateTime(rawUntil) : null;

    let baseText: string | null = null;
    for (const key of ['message', 'notice', 'text', 'reason', 'status']) {
      const val = obj[key];
      if (typeof val === 'string' && val.trim()) {
        baseText = val;
        break;
      }
    }

    if (baseText && formattedUntil && rawUntil && baseText.includes(rawUntil)) {
      return baseText.replace(rawUntil, formattedUntil);
    }
    if (baseText && formattedUntil) {
      return `${baseText} (jusqu'au ${formattedUntil})`;
    }
    if (baseText) return baseText;
    if (formattedUntil) return `Accès temporaire jusqu'au ${formattedUntil}`;
  }
  return null;
}

export function displayResidentFullName(resident?: ResidentProfile): string {
  if (!resident) return 'Compte Résident';
  if (resident.fullName?.trim()) return resident.fullName.trim();
  if (resident.familyMember?.displayName?.trim()) return resident.familyMember.displayName.trim();
  if (resident.familyMember?.name?.trim()) return resident.familyMember.name.trim();
  const joined = [resident.firstName, resident.lastName]
    .filter((p): p is string => Boolean(p && p.trim()))
    .join(' ')
    .trim();
  return joined || 'Résident';
}

export function displayResidentLotLabel(resident?: ResidentProfile): string {
  if (!resident) return '';
  const parts: string[] = [];
  if (resident.section?.trim()) parts.push(`Bât. ${resident.section.trim()}`);
  if (resident.apartment?.trim()) parts.push(`Apt ${resident.apartment.trim()}`);
  return parts.join(' • ') || 'Résidence';
}

export function resolvedIsFamilyMember(resident?: ResidentProfile): boolean {
  return Boolean(resident?.isFamilyMember || resident?.familyMember);
}

export function displayRelationLabel(resident?: ResidentProfile): string | null {
  const raw =
    resident?.relation?.trim() ||
    resident?.familyMember?.relation?.trim() ||
    '';
  if (!raw) return null;
  switch (raw.toLowerCase()) {
    case 'spouse':
      return 'Conjoint(e)';
    case 'son':
      return 'Fils';
    case 'daughter':
      return 'Fille';
    case 'parent':
      return 'Parent';
    case 'sibling':
      return 'Frère / Sœur';
    case 'other':
      return 'Membre';
    default:
      return raw;
  }
}

export function resolvedMustChangePassword(resident?: ResidentProfile): boolean {
  return Boolean(resident?.mustChangePassword || resident?.familyMember?.mustChangePassword);
}

export function getDeviceDisplayName(device: ServerDevice): string {
  const fallback = device.isElevator ? 'Ascenseur' : 'Accès';
  return stripDeviceBrandAndModel(device.name, fallback);
}

export function isDeviceOnline(device: ServerDevice): boolean {
  return (device.status ?? '').toLowerCase() === 'online';
}

export function getCameraDisplayName(camera: RtspCamera): string {
  return stripDeviceBrandAndModel(camera.name, 'Interphone');
}

export function deviceToRtspCamera(device: ServerDevice): RtspCamera {
  return {
    deviceId: device.id,
    name: device.name,
    model: device.model,
    type: device.type,
    buildingSection: device.buildingSection,
    facility: device.facility,
    ip: device.directIp || device.lanIp || device.wanIp,
    lanIp: device.lanIp,
    wanIp: device.wanIp,
    preferredIpType: device.preferredIpType,
    sipPort: device.sipPort ?? 5060,
    directSipUri: device.directSipUri,
    sipExtension: device.sipExtension,
    rtspPort: device.rtspPort ?? 554,
    rtspMainPath: device.rtspMainPath,
    rtspSubPath: device.rtspSubPath,
    rtspUsername: device.rtspUsername,
    rtspPassword: device.rtspPassword,
    rtspMainUrl: device.rtspMainUrl,
    rtspSubUrl: device.rtspSubUrl,
    snapshotUrl: device.snapshotUrl,
  };
}

export function isSipServerMode(sip?: SipProfileBundle): boolean {
  if (!sip) return false;
  const mode = (sip.mode ?? '').trim().toLowerCase();
  if (mode === 'sip_server') return Boolean(sip.available && sip.server);
  if (mode === 'ip_direct' || mode === 'unavailable') return false;
  return Boolean(sip.available && sip.server);
}

export function isIpDirectMode(sip?: SipProfileBundle): boolean {
  if (!sip) return false;
  const mode = (sip.mode ?? '').trim().toLowerCase();
  if (mode === 'ip_direct') return true;
  if (mode === 'sip_server' || mode === 'unavailable') return false;
  return Boolean(!sip.available && sip.directCallAvailable);
}

export function isValidNfcHexCode(raw?: string | null): boolean {
  if (!raw) return false;
  const clean = raw.trim().toUpperCase();
  return clean.length >= 8 && clean.length <= 64 && clean.length % 2 === 0 && /^[0-9A-F]+$/.test(clean);
}

export function resolveNfcProvisioning(data?: ResidentDataResponse | null): {
  isGranted: boolean;
  normalizedNfcCode: string | null;
} {
  if (!data) return { isGranted: false, normalizedNfcCode: null };
  const nfcObj = data.nfc || data.nfcAccess || data.nfcConfig;
  const granted = nfcObj
    ? Boolean(nfcObj.granted ?? nfcObj.enabled ?? nfcObj.allowed ?? nfcObj.hasAccess)
    : Boolean(
        data.resident?.nfcGranted ??
          data.resident?.nfcEnabled ??
          data.resident?.hasNfcAccess ??
          data.resident?.nfcAllowed
      );

  if (!granted) return { isGranted: false, normalizedNfcCode: null };

  const candidates = [
    nfcObj?.nfcCode,
    nfcObj?.code,
    nfcObj?.cardCode,
    nfcObj?.hexCode,
    data.resident?.nfcCode,
    data.resident?.nfcCardCode,
    data.resident?.nfcHexCode,
  ];
  const validCode =
    candidates
      .map((c) => c?.trim().toUpperCase())
      .find((c) => isValidNfcHexCode(c)) ?? null;

  return {
    isGranted: validCode !== null || granted,
    normalizedNfcCode: validCode,
  };
}

export function isInvoicePaid(inv: ServerInvoice): boolean {
  return (inv.status ?? '').toLowerCase() === 'paid';
}

export function isInvoiceLate(inv: ServerInvoice): boolean {
  const s = (inv.status ?? '').toLowerCase();
  return s === 'late' || s === 'overdue';
}

export function isInvoiceDisputed(inv: ServerInvoice): boolean {
  return (inv.status ?? '').toLowerCase() === 'disputed';
}

export function invoiceFrenchStatus(inv: ServerInvoice): string {
  if (isInvoicePaid(inv)) return 'Payé';
  if (isInvoiceLate(inv)) return 'En retard';
  if (isInvoiceDisputed(inv)) return 'Litige';
  return 'En attente';
}

export function invoicePeriodLabel(inv: ServerInvoice): string | null {
  const start = inv.periodStart?.trim() ? formatDate(inv.periodStart) : null;
  const end = inv.periodEnd?.trim() ? formatDate(inv.periodEnd) : null;
  if (start && end) return `Période : ${start} → ${end}`;
  if (start) return `Début : ${start}`;
  if (end) return `Fin : ${end}`;
  return null;
}

export function mapServerCommunityMessage(raw: ServerCommunityMessage): CommunityMessage {
  const roleRaw = (raw.senderRole ?? '').trim().toUpperCase();
  let senderRole: MessageSenderRole = 'SYNDIC';
  if (roleRaw === 'SECURITY' || roleRaw === 'GUARD' || roleRaw === 'GARDIEN') {
    senderRole = 'SECURITY';
  } else if (roleRaw === 'NEIGHBOR' || roleRaw === 'VOISIN') {
    senderRole = 'NEIGHBOR';
  } else if (roleRaw === 'RESIDENT') {
    senderRole = 'RESIDENT';
  }

  const catRaw = (raw.category ?? '').trim().toUpperCase();
  let category: MessageCategory = 'ANNOUNCEMENT';
  if (catRaw === 'MAINTENANCE' || catRaw === 'TRAVAUX') {
    category = 'MAINTENANCE';
  } else if (catRaw === 'SECURITY' || catRaw === 'SECURITE' || catRaw === 'SÉCURITÉ') {
    category = 'SECURITY';
  } else if (catRaw === 'NEIGHBORHOOD' || catRaw === 'VOISINAGE') {
    category = 'NEIGHBORHOOD';
  }

  let ts = Date.now();
  if (typeof raw.timestamp === 'number' && raw.timestamp > 0) {
    ts = raw.timestamp < 10_000_000_000 ? raw.timestamp * 1000 : raw.timestamp;
  } else if (raw.createdAt) {
    ts = parseIsoTimestampMillis(raw.createdAt) ?? ts;
  }

  return {
    id: raw.id,
    senderName: raw.senderName?.trim() || 'Syndic',
    senderRole,
    category,
    subject: raw.subject?.trim() || 'Message de la résidence',
    body: raw.body?.trim() || '',
    timestamp: ts,
    isRead: Boolean(raw.isRead),
    isPinned: Boolean(raw.isPinned),
    isFromMe: Boolean(raw.isFromMe),
  };
}

export const ROLE_LABELS: Record<MessageSenderRole, string> = {
  SYNDIC: 'Syndic',
  SECURITY: 'Gardiennage',
  NEIGHBOR: 'Voisinage',
  RESIDENT: 'Résident',
};

export const CATEGORY_LABELS: Record<MessageCategory, string> = {
  ANNOUNCEMENT: 'Annonces',
  MAINTENANCE: 'Travaux',
  SECURITY: 'Sécurité',
  NEIGHBORHOOD: 'Voisinage',
};
