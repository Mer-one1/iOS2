import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  AccessLog,
  AuthDestination,
  CommunityMessage,
  DEFAULT_SERVER_INPUT,
  deviceToRtspCamera,
  getCameraDisplayName,
  getDeviceDisplayName,
  HomeSection,
  LogType,
  MainTab,
  mapServerCommunityMessage,
  normalizeServerBaseUrl,
  ResidentDataResponse,
  resolveNfcProvisioning,
  resolvedMustChangePassword,
  RtspCamera,
  ServerDevice,
} from '../models/ilicosModels';
import { IlicosApiClient } from '../services/ilicosApiClient';
import { StorageService } from '../services/storageService';

export interface IntercomUiState {
  authDestination: AuthDestination;
  serverBaseUrl: string;
  lastServerUrl: string;
  lastLoginUsername: string;
  lastLoginPassword: string;
  rememberCredentials: boolean;
  isCheckingServer: boolean;
  serverCheckError: string | null;
  isLoggingIn: boolean;
  loginError: string | null;
  sessionExpiredMessage: string | null;
  sessionReplacedAlert: boolean;
  isChangeServerDialogOpen: boolean;

  residentData: ResidentDataResponse | null;
  isRefreshingData: boolean;
  syncErrorMessage: string | null;
  mustChangePassword: boolean;
  isMustChangePasswordPromptVisible: boolean;
  isChangePasswordDialogOpen: boolean;
  isChangingPassword: boolean;
  changePasswordError: string | null;
  changePasswordSuccessMessage: string | null;

  selectedTab: MainTab;
  isReachable: boolean;
  expandedSection: HomeSection | null;

  selectedCameraDeviceId: number | null;
  selectedDoorDeviceId: number | null;
  selectedElevatorDeviceId: number | null;
  selectedElevatorFloor: string | null;

  isLiveStreaming: boolean;
  snapshotUri: string | null;
  isFetchingSnapshot: boolean;
  streamErrorMessage: string | null;
  lastSnapshotAt: number | null;

  isUnlockingDoor: boolean;
  doorUnlockMessage: string | null;
  doorUnlockIsError: boolean;

  isElevatorCommandPending: boolean;
  lastElevatorFloor: string | null;
  elevatorStatusMessage: string;
  elevatorIsError: boolean;

  logs: AccessLog[];
  messages: CommunityMessage[];
  unreadMessagesCount: number;
  isRefreshingMessages: boolean;
  messagesErrorMessage: string | null;
  isSettingsOpen: boolean;
  isLogsSheetOpen: boolean;

  isNfcGrantedByServer: boolean;
  nfcServerCode: string | null;
}

export interface DerivedIntercomState {
  doorDevices: ServerDevice[];
  elevatorDevices: ServerDevice[];
  rtspCameras: RtspCamera[];
  hasIntercoms: boolean;
  selectedCamera: RtspCamera | null;
  selectedDoorDevice: ServerDevice | null;
  selectedElevatorDevice: ServerDevice | null;
  isGlobalPaymentOverdue: boolean;
}

interface IlicosContextValue {
  state: IntercomUiState;
  derived: DerivedIntercomState;
  openChangeServerDialog: () => void;
  dismissChangeServerDialog: () => void;
  clearServerCheckError: () => void;
  verifyAndSaveServerUrl: (rawInput: string) => Promise<void>;
  clearLoginError: () => void;
  dismissSessionReplacedAlert: () => void;
  login: (username: string, password: string, rememberCredentials: boolean) => Promise<void>;
  logout: () => Promise<void>;
  refreshResidentData: (silent?: boolean) => Promise<void>;
  selectTab: (tab: MainTab) => void;
  selectSection: (section: HomeSection) => void;
  selectCamera: (cameraDeviceId: number) => void;
  selectDoorDevice: (deviceId: number) => void;
  selectElevatorDevice: (deviceId: number) => void;
  selectElevatorFloor: (floor: string) => void;
  toggleLiveStream: () => void;
  fetchSnapshot: () => Promise<void>;
  quickUnlockMatchedCameraDoor: () => Promise<void>;
  unlockSelectedDoor: () => Promise<void>;
  unlockElevator: () => Promise<void>;
  callElevatorToFloor: (floor: string) => Promise<void>;
  clearLogs: () => Promise<void>;
  setLogsSheetOpen: (isOpen: boolean) => void;
  setSettingsOpen: (isOpen: boolean) => void;
  refreshCommunityMessages: (silent?: boolean) => Promise<void>;
  clearMessagesError: () => void;
  markMessageAsRead: (messageId: number) => Promise<void>;
  markAllMessagesAsRead: () => Promise<void>;
  deleteCommunityMessage: (messageId: number) => Promise<void>;
  dismissMustChangePasswordPrompt: () => void;
  openChangePasswordDialog: () => void;
  dismissChangePasswordDialog: () => void;
  clearChangePasswordError: () => void;
  submitChangePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<void>;
}

const initialState: IntercomUiState = {
  authDestination: 'LOADING',
  serverBaseUrl: '',
  lastServerUrl: DEFAULT_SERVER_INPUT,
  lastLoginUsername: '',
  lastLoginPassword: '',
  rememberCredentials: true,
  isCheckingServer: false,
  serverCheckError: null,
  isLoggingIn: false,
  loginError: null,
  sessionExpiredMessage: null,
  sessionReplacedAlert: false,
  isChangeServerDialogOpen: false,

  residentData: null,
  isRefreshingData: false,
  syncErrorMessage: null,
  mustChangePassword: false,
  isMustChangePasswordPromptVisible: false,
  isChangePasswordDialogOpen: false,
  isChangingPassword: false,
  changePasswordError: null,
  changePasswordSuccessMessage: null,

  selectedTab: 'HOME',
  isReachable: false,
  expandedSection: null,

  selectedCameraDeviceId: null,
  selectedDoorDeviceId: null,
  selectedElevatorDeviceId: null,
  selectedElevatorFloor: null,

  isLiveStreaming: false,
  snapshotUri: null,
  isFetchingSnapshot: false,
  streamErrorMessage: null,
  lastSnapshotAt: null,

  isUnlockingDoor: false,
  doorUnlockMessage: null,
  doorUnlockIsError: false,

  isElevatorCommandPending: false,
  lastElevatorFloor: null,
  elevatorStatusMessage: '',
  elevatorIsError: false,

  logs: [],
  messages: [],
  unreadMessagesCount: 0,
  isRefreshingMessages: false,
  messagesErrorMessage: null,
  isSettingsOpen: false,
  isLogsSheetOpen: false,

  isNfcGrantedByServer: false,
  nfcServerCode: null,
};

const IlicosAppContext = createContext<IlicosContextValue | null>(null);

export const IlicosAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<IntercomUiState>(initialState);
  const stateRef = useRef<IntercomUiState>(initialState);
  stateRef.current = state;

  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snapshotInFlightRef = useRef(false);

  const appendLog = useCallback(
    (title: string, description: string, type: LogType, isSuccess = true) => {
      const entry: AccessLog = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        title,
        description,
        type,
        isSuccess,
      };
      setState((prev) => {
        const nextLogs = [entry, ...prev.logs].slice(0, 200);
        void StorageService.saveAccessLogs(nextLogs);
        return { ...prev, logs: nextLogs };
      });
    },
    []
  );

  const scheduleFeedbackClear = useCallback(() => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      setState((prev) => ({
        ...prev,
        doorUnlockMessage: null,
        doorUnlockIsError: false,
      }));
    }, 4500);
  }, []);

  const applyLocalOverdueLock = useCallback(() => {
    setState((prev) => {
      const data = prev.residentData;
      if (!data) return prev;
      const updatedDevices = (data.devices ?? []).map((d) => ({
        ...d,
        canUnlock: false,
        lockReason: 'PAYMENT_OVERDUE',
      }));
      const updatedResident = data.resident
        ? { ...data.resident, isPaymentOverdue: true }
        : undefined;
      const updatedSummary = data.payments?.summary
        ? { ...data.payments.summary, isOverdue: true }
        : undefined;
      return {
        ...prev,
        residentData: {
          ...data,
          resident: updatedResident,
          devices: updatedDevices,
          payments: data.payments ? { ...data.payments, summary: updatedSummary } : undefined,
        },
      };
    });
  }, []);

  const handleSessionExpired = useCallback(async (message: string, code?: string) => {
    await StorageService.clearAuthSession();
    const isReplaced = code === 'SESSION_REPLACED';
    const resolvedMessage = isReplaced
      ? 'Vous avez été déconnecté car ce compte a été connecté sur un autre téléphone ou fermé par la gestion.'
      : message.trim() || 'Session expirée. Veuillez vous reconnecter.';

    setState((prev) => ({
      ...prev,
      authDestination: 'LOGIN',
      residentData: null,
      isRefreshingData: false,
      isRefreshingMessages: false,
      isUnlockingDoor: false,
      isElevatorCommandPending: false,
      isChangingPassword: false,
      isSettingsOpen: false,
      isLogsSheetOpen: false,
      isChangePasswordDialogOpen: false,
      isChangeServerDialogOpen: false,
      isMustChangePasswordPromptVisible: false,
      mustChangePassword: false,
      changePasswordError: null,
      changePasswordSuccessMessage: null,
      isLiveStreaming: false,
      snapshotUri: null,
      isNfcGrantedByServer: false,
      nfcServerCode: null,
      messages: [],
      unreadMessagesCount: 0,
      sessionExpiredMessage: resolvedMessage,
      sessionReplacedAlert: isReplaced,
    }));
  }, []);

  const applyResidentData = useCallback((data: ResidentDataResponse) => {
    const nfcInfo = resolveNfcProvisioning(data);
    const serverMustChange = resolvedMustChangePassword(data.resident);
    const rawMessages = data.communityMessages ?? data.messages;
    const mappedMessages = rawMessages ? rawMessages.map(mapServerCommunityMessage) : null;

    setState((prev) => {
      const devices = data.devices ?? [];
      const doors = devices.filter((d) => !d.isElevator);
      const elevators = devices.filter((d) => Boolean(d.isElevator));
      const profileCameras = data.sipProfile?.rtspCameras ?? [];
      const cameras: RtspCamera[] =
        profileCameras.length > 0
          ? profileCameras
          : devices.filter((d) => Boolean(d.isIntercom)).map(deviceToRtspCamera);

      const nextDoorId =
        doors.find((d) => d.id === prev.selectedDoorDeviceId)?.id ?? doors[0]?.id ?? null;
      const nextElevatorId =
        elevators.find((d) => d.id === prev.selectedElevatorDeviceId)?.id ??
        elevators[0]?.id ??
        null;
      const activeElevator = elevators.find((d) => d.id === nextElevatorId);
      const allowedFloors = activeElevator?.allowedFloors ?? [];
      const nextFloor =
        prev.selectedElevatorFloor && allowedFloors.includes(prev.selectedElevatorFloor)
          ? prev.selectedElevatorFloor
          : allowedFloors[0] ?? null;

      const nextCameraId =
        cameras.find((c) => c.deviceId === prev.selectedCameraDeviceId)?.deviceId ??
        cameras[0]?.deviceId ??
        null;

      const newlyFlaggedMustChange = serverMustChange && !prev.mustChangePassword;
      const nextMessages = mappedMessages ?? prev.messages;

      return {
        ...prev,
        residentData: data,
        selectedDoorDeviceId: nextDoorId,
        selectedElevatorDeviceId: nextElevatorId,
        selectedElevatorFloor: nextFloor,
        selectedCameraDeviceId: nextCameraId,
        isNfcGrantedByServer: nfcInfo.isGranted,
        nfcServerCode: nfcInfo.normalizedNfcCode,
        mustChangePassword: serverMustChange,
        isMustChangePasswordPromptVisible: serverMustChange
          ? prev.isMustChangePasswordPromptVisible || newlyFlaggedMustChange
          : false,
        messages: nextMessages,
        unreadMessagesCount: nextMessages.filter((m) => !m.isRead).length,
      };
    });
  }, []);

  const refreshResidentData = useCallback(
    async (silent = false) => {
      if (stateRef.current.authDestination !== 'MAIN') return;
      if (!silent && stateRef.current.isRefreshingData) return;

      if (!silent) {
        setState((prev) => ({ ...prev, isRefreshingData: true, syncErrorMessage: null }));
      }

      const result = await IlicosApiClient.fetchResidentData();
      if (!result.ok) {
        if (result.unauthorized) {
          await handleSessionExpired(result.message, result.code);
          return;
        }
        if (!silent) {
          setState((prev) => ({
            ...prev,
            isRefreshingData: false,
            isReachable: false,
            syncErrorMessage: result.message,
          }));
        }
        return;
      }

      let data = result.data;
      if (!data.sipProfile) {
        const sipRes = await IlicosApiClient.fetchSipProfile();
        if (sipRes.ok) {
          data = { ...data, sipProfile: sipRes.data };
        } else if (sipRes.unauthorized) {
          await handleSessionExpired(sipRes.message, sipRes.code);
          return;
        }
      }

      await StorageService.updateCachedResidentData(data);
      applyResidentData(data);
      setState((prev) => ({
        ...prev,
        isRefreshingData: silent ? prev.isRefreshingData : false,
        isReachable: true,
        syncErrorMessage: null,
      }));
    },
    [applyResidentData, handleSessionExpired]
  );

  const refreshCommunityMessages = useCallback(
    async (silent = false) => {
      if (stateRef.current.authDestination !== 'MAIN') return;
      if (stateRef.current.isRefreshingMessages) return;

      if (!silent) {
        setState((prev) => ({ ...prev, isRefreshingMessages: true, messagesErrorMessage: null }));
      }

      const result = await IlicosApiClient.fetchCommunityMessages();
      if (!result.ok) {
        if (result.unauthorized) {
          await handleSessionExpired(result.message, result.code);
          return;
        }
        if (!silent) {
          setState((prev) => ({
            ...prev,
            isRefreshingMessages: false,
            messagesErrorMessage: result.message,
          }));
        }
        return;
      }

      const mapped = result.data.map(mapServerCommunityMessage);
      setState((prev) => ({
        ...prev,
        messages: mapped,
        unreadMessagesCount: mapped.filter((m) => !m.isRead).length,
        isRefreshingMessages: false,
        messagesErrorMessage: null,
        isReachable: true,
      }));
    },
    [handleSessionExpired]
  );

  // Initial session hydration
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = await StorageService.loadSession();
      if (cancelled) return;

      const savedUrl = loaded.serverBaseUrl ?? '';
      const lastServerUrl = loaded.lastServerUrl ?? (savedUrl || DEFAULT_SERVER_INPUT);
      const baseFields = {
        serverBaseUrl: savedUrl,
        lastServerUrl,
        lastLoginUsername: loaded.lastLoginUsername ?? '',
        lastLoginPassword: loaded.lastLoginPassword ?? '',
        rememberCredentials: loaded.rememberCredentials,
        logs: loaded.accessLogs,
      };

      if (!savedUrl) {
        setState((prev) => ({
          ...prev,
          ...baseFields,
          authDestination: 'SERVER_SETUP',
        }));
      } else if (!loaded.authToken) {
        setState((prev) => ({
          ...prev,
          ...baseFields,
          authDestination: 'LOGIN',
        }));
      } else {
        setState((prev) => ({
          ...prev,
          ...baseFields,
          authDestination: 'MAIN',
        }));
        if (loaded.cachedResidentData) {
          applyResidentData(loaded.cachedResidentData);
        }
        void refreshResidentData(false);
      }
    })();

    return () => {
      cancelled = true;
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, [applyResidentData, refreshResidentData]);

  // Foreground message polling (every 45s while authenticated & active)
  useEffect(() => {
    if (state.authDestination !== 'MAIN') return;
    let tick = 0;
    const interval = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      void refreshCommunityMessages(true);
      tick += 1;
      if (tick % 4 === 0) {
        void refreshResidentData(true);
      }
    }, 45_000);

    const appStateSub = AppState.addEventListener('change', (nextStatus: AppStateStatus) => {
      if (nextStatus === 'active' && stateRef.current.authDestination === 'MAIN') {
        void refreshCommunityMessages(true);
      }
    });

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [state.authDestination, refreshCommunityMessages, refreshResidentData]);

  // Derived selectors
  const derived = useMemo<DerivedIntercomState>(() => {
    const devices = state.residentData?.devices ?? [];
    const doorDevices = devices.filter((d) => !d.isElevator);
    const elevatorDevices = devices.filter((d) => Boolean(d.isElevator));
    const profileCams = state.residentData?.sipProfile?.rtspCameras ?? [];
    const rtspCameras =
      profileCams.length > 0
        ? profileCams
        : devices.filter((d) => Boolean(d.isIntercom)).map(deviceToRtspCamera);
    const hasIntercoms = rtspCameras.length > 0 || devices.some((d) => Boolean(d.isIntercom));
    const selectedCamera =
      rtspCameras.find((c) => c.deviceId === state.selectedCameraDeviceId) ??
      rtspCameras[0] ??
      null;
    const selectedDoorDevice =
      doorDevices.find((d) => d.id === state.selectedDoorDeviceId) ?? doorDevices[0] ?? null;
    const selectedElevatorDevice =
      elevatorDevices.find((d) => d.id === state.selectedElevatorDeviceId) ??
      elevatorDevices[0] ??
      null;
    const isGlobalPaymentOverdue =
      Boolean(state.residentData?.resident?.isPaymentOverdue) ||
      Boolean(state.residentData?.payments?.summary?.isOverdue);

    return {
      doorDevices,
      elevatorDevices,
      rtspCameras,
      hasIntercoms,
      selectedCamera,
      selectedDoorDevice,
      selectedElevatorDevice,
      isGlobalPaymentOverdue,
    };
  }, [
    state.residentData,
    state.selectedCameraDeviceId,
    state.selectedDoorDeviceId,
    state.selectedElevatorDeviceId,
  ]);

  const fetchSnapshot = useCallback(async () => {
    if (snapshotInFlightRef.current) return;
    const snapshotUrl = derived.selectedCamera?.snapshotUrl?.trim();
    if (!snapshotUrl) {
      setState((prev) => ({
        ...prev,
        isLiveStreaming: false,
        streamErrorMessage: 'Capture instantanée non disponible pour cette caméra',
      }));
      return;
    }

    snapshotInFlightRef.current = true;
    setState((prev) => ({ ...prev, isFetchingSnapshot: true }));
    const res = await IlicosApiClient.fetchSnapshotDataUri(snapshotUrl);
    snapshotInFlightRef.current = false;

    if (res.ok) {
      setState((prev) => ({
        ...prev,
        snapshotUri: res.dataUri,
        isFetchingSnapshot: false,
        streamErrorMessage: null,
        lastSnapshotAt: Date.now(),
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isFetchingSnapshot: false,
        streamErrorMessage: res.message,
      }));
    }
  }, [derived.selectedCamera]);

  // Snapshot polling loop when "Voir Direct" is active
  useEffect(() => {
    if (
      state.authDestination !== 'MAIN' ||
      state.selectedTab !== 'HOME' ||
      state.expandedSection !== 'VIDEO_CALLS' ||
      !state.isLiveStreaming
    ) {
      return;
    }

    void fetchSnapshot();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        void fetchSnapshot();
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [
    state.authDestination,
    state.selectedTab,
    state.expandedSection,
    state.isLiveStreaming,
    derived.selectedCamera?.deviceId,
    fetchSnapshot,
  ]);

  // Actions
  const openChangeServerDialog = useCallback(() => {
    setState((prev) => ({ ...prev, isChangeServerDialogOpen: true, serverCheckError: null }));
  }, []);

  const dismissChangeServerDialog = useCallback(() => {
    setState((prev) => ({ ...prev, isChangeServerDialogOpen: false, serverCheckError: null }));
  }, []);

  const clearServerCheckError = useCallback(() => {
    setState((prev) => ({ ...prev, serverCheckError: null }));
  }, []);

  const verifyAndSaveServerUrl = useCallback(async (rawInput: string) => {
    if (stateRef.current.isCheckingServer) return;
    const attemptedUrl = normalizeServerBaseUrl(rawInput) ?? rawInput.trim();
    setState((prev) => ({
      ...prev,
      isCheckingServer: true,
      serverCheckError: null,
      lastServerUrl: attemptedUrl || prev.lastServerUrl,
    }));

    if (attemptedUrl) {
      await StorageService.saveLastServerUrl(attemptedUrl);
    }

    const res = await IlicosApiClient.pingServer(rawInput);
    if (!res.ok) {
      setState((prev) => ({
        ...prev,
        isCheckingServer: false,
        serverCheckError: res.message,
      }));
      return;
    }

    const normalizedUrl = res.data.normalizedUrl;
    const wasSignedIn = stateRef.current.authDestination === 'MAIN';
    const urlChanged = normalizedUrl !== stateRef.current.serverBaseUrl;

    if (wasSignedIn && urlChanged) {
      await IlicosApiClient.logout();
    }
    await StorageService.saveServerBaseUrl(normalizedUrl);

    if (wasSignedIn && urlChanged) {
      await StorageService.clearAuthSession();
      setState((prev) => ({
        ...prev,
        isCheckingServer: false,
        serverBaseUrl: normalizedUrl,
        lastServerUrl: normalizedUrl,
        authDestination: 'LOGIN',
        residentData: null,
        isChangeServerDialogOpen: false,
        isSettingsOpen: false,
        isLogsSheetOpen: false,
        isChangePasswordDialogOpen: false,
        isMustChangePasswordPromptVisible: false,
        mustChangePassword: false,
        isReachable: true,
        loginError: null,
        sessionExpiredMessage: null,
        sessionReplacedAlert: false,
        syncErrorMessage: null,
        isNfcGrantedByServer: false,
        nfcServerCode: null,
        messages: [],
        unreadMessagesCount: 0,
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isCheckingServer: false,
        serverBaseUrl: normalizedUrl,
        lastServerUrl: normalizedUrl,
        authDestination: wasSignedIn ? 'MAIN' : 'LOGIN',
        isChangeServerDialogOpen: false,
        isReachable: true,
        serverCheckError: null,
      }));
    }
    appendLog('Serveur ilicosCloud', `Serveur vérifié (${normalizedUrl})`, 'SYSTEM');
  }, [appendLog]);

  const clearLoginError = useCallback(() => {
    setState((prev) => ({
      ...prev,
      loginError: null,
      sessionExpiredMessage: null,
      sessionReplacedAlert: false,
    }));
  }, []);

  const dismissSessionReplacedAlert = useCallback(() => {
    setState((prev) => ({ ...prev, sessionReplacedAlert: false }));
  }, []);

  const login = useCallback(
    async (username: string, password: string, rememberCredentials: boolean) => {
      if (stateRef.current.isLoggingIn) return;
      const cleanUser = username.trim();
      if (!cleanUser || !password) {
        setState((prev) => ({
          ...prev,
          loginError:
            'Veuillez saisir votre identifiant (email ou nom complet) et votre mot de passe.',
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isLoggingIn: true,
        loginError: null,
        sessionExpiredMessage: null,
        sessionReplacedAlert: false,
        rememberCredentials,
      }));

      const res = await IlicosApiClient.login(cleanUser, password);
      if (!res.ok) {
        setState((prev) => ({
          ...prev,
          isLoggingIn: false,
          loginError: res.message,
        }));
        return;
      }

      const loginResp = res.data;
      const token = loginResp.token ?? '';
      await StorageService.saveAuthSession(token, loginResp.residentData);
      await StorageService.saveLoginCredentials(cleanUser, password, rememberCredentials);

      const mustChange =
        Boolean(loginResp.user?.mustChangePassword) ||
        resolvedMustChangePassword(loginResp.residentData?.resident);

      setState((prev) => ({
        ...prev,
        isLoggingIn: false,
        authDestination: 'MAIN',
        selectedTab: 'HOME',
        isReachable: true,
        loginError: null,
        sessionExpiredMessage: null,
        sessionReplacedAlert: false,
        syncErrorMessage: null,
        mustChangePassword: mustChange,
        isMustChangePasswordPromptVisible: mustChange,
        lastLoginUsername: rememberCredentials ? cleanUser : '',
        lastLoginPassword: rememberCredentials ? password : '',
        rememberCredentials,
      }));

      if (loginResp.residentData) {
        applyResidentData(loginResp.residentData);
      } else {
        await refreshResidentData(false);
      }

      const residentName = loginResp.user?.name || cleanUser;
      appendLog('Connexion', `Session ouverte pour ${residentName}`, 'SYSTEM');
    },
    [appendLog, applyResidentData, refreshResidentData]
  );

  const logout = useCallback(async () => {
    await IlicosApiClient.logout();
    await StorageService.clearAuthSession();
    setState((prev) => ({
      ...prev,
      authDestination: 'LOGIN',
      residentData: null,
      isSettingsOpen: false,
      isLogsSheetOpen: false,
      isChangePasswordDialogOpen: false,
      isMustChangePasswordPromptVisible: false,
      mustChangePassword: false,
      changePasswordError: null,
      changePasswordSuccessMessage: null,
      isLiveStreaming: false,
      snapshotUri: null,
      doorUnlockMessage: null,
      syncErrorMessage: null,
      messagesErrorMessage: null,
      loginError: null,
      sessionExpiredMessage: null,
      sessionReplacedAlert: false,
      isNfcGrantedByServer: false,
      nfcServerCode: null,
      messages: [],
      unreadMessagesCount: 0,
    }));
    appendLog('Déconnexion', 'Session résident fermée', 'SYSTEM');
  }, [appendLog]);

  const selectTab = useCallback(
    (tab: MainTab) => {
      setState((prev) => ({
        ...prev,
        selectedTab: tab,
        isLiveStreaming: tab !== 'HOME' ? false : prev.isLiveStreaming,
      }));
      if (tab === 'MESSAGES') {
        void refreshCommunityMessages(false);
      } else if (tab === 'PAYMENTS') {
        void refreshResidentData(true);
      }
    },
    [refreshCommunityMessages, refreshResidentData]
  );

  const selectSection = useCallback((section: HomeSection) => {
    setState((prev) => {
      const next = prev.expandedSection === section ? null : section;
      return {
        ...prev,
        expandedSection: next,
        isLiveStreaming: next !== 'VIDEO_CALLS' ? false : prev.isLiveStreaming,
      };
    });
  }, []);

  const selectCamera = useCallback((cameraDeviceId: number) => {
    setState((prev) => ({
      ...prev,
      selectedCameraDeviceId: cameraDeviceId,
      snapshotUri: null,
      streamErrorMessage: null,
    }));
  }, []);

  const selectDoorDevice = useCallback((deviceId: number) => {
    setState((prev) => ({
      ...prev,
      selectedDoorDeviceId: deviceId,
      doorUnlockMessage: null,
      doorUnlockIsError: false,
    }));
  }, []);

  const selectElevatorDevice = useCallback((deviceId: number) => {
    setState((prev) => {
      const elevator = (prev.residentData?.devices ?? []).find(
        (d) => d.isElevator && d.id === deviceId
      );
      const floors = elevator?.allowedFloors ?? [];
      const nextFloor =
        prev.selectedElevatorFloor && floors.includes(prev.selectedElevatorFloor)
          ? prev.selectedElevatorFloor
          : floors[0] ?? null;
      return {
        ...prev,
        selectedElevatorDeviceId: deviceId,
        selectedElevatorFloor: nextFloor,
        elevatorIsError: false,
        elevatorStatusMessage: '',
      };
    });
  }, []);

  const selectElevatorFloor = useCallback((floor: string) => {
    setState((prev) => ({ ...prev, selectedElevatorFloor: floor }));
  }, []);

  const toggleLiveStream = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isLiveStreaming: !prev.isLiveStreaming,
      streamErrorMessage: !prev.isLiveStreaming ? null : prev.streamErrorMessage,
    }));
  }, []);

  const unlockDeviceById = useCallback(
    async (deviceId: number, deviceName: string, action: string, relayNum?: number) => {
      if (stateRef.current.isUnlockingDoor) return;
      setState((prev) => ({
        ...prev,
        isUnlockingDoor: true,
        doorUnlockMessage: null,
        doorUnlockIsError: false,
      }));

      const res = await IlicosApiClient.unlockDevice({ deviceId, action, relayNum });
      if (res.ok) {
        const msg = res.data.message?.trim() || `Ouverture transmise (${deviceName})`;
        setState((prev) => ({
          ...prev,
          isUnlockingDoor: false,
          doorUnlockMessage: msg,
          doorUnlockIsError: false,
          isReachable: true,
        }));
        appendLog('Ouverture Porte', `${deviceName} — ${msg}`, 'DOOR_OPEN', true);
        scheduleFeedbackClear();
      } else if (res.unauthorized) {
        await handleSessionExpired(res.message, res.code);
      } else {
        if (res.code === 'PAYMENT_OVERDUE') applyLocalOverdueLock();
        setState((prev) => ({
          ...prev,
          isUnlockingDoor: false,
          doorUnlockMessage: res.message,
          doorUnlockIsError: true,
        }));
        appendLog('Ouverture Refusée', `${deviceName} — ${res.message}`, 'DOOR_OPEN', false);
        scheduleFeedbackClear();
      }
    },
    [appendLog, applyLocalOverdueLock, handleSessionExpired, scheduleFeedbackClear]
  );

  const unlockSelectedDoor = useCallback(async () => {
    const device = derived.selectedDoorDevice;
    if (!device) return;
    if (device.canUnlock === false) {
      setState((prev) => ({
        ...prev,
        doorUnlockMessage: 'Accès verrouillé — Paiement en retard',
        doorUnlockIsError: true,
      }));
      return;
    }
    await unlockDeviceById(
      device.id,
      getDeviceDisplayName(device),
      'open-relay',
      device.relayNum ?? 1
    );
  }, [derived.selectedDoorDevice, unlockDeviceById]);

  const quickUnlockMatchedCameraDoor = useCallback(async () => {
    const camera = derived.selectedCamera;
    const devices = stateRef.current.residentData?.devices ?? [];
    const matchedDevice =
      derived.doorDevices.find(
        (d) =>
          (camera && d.id === camera.deviceId) ||
          (camera?.sipExtension && d.sipExtension === camera.sipExtension)
      ) ??
      (camera ? devices.find((d) => d.id === camera.deviceId) : undefined) ??
      derived.selectedDoorDevice;

    if (matchedDevice) {
      if (matchedDevice.canUnlock === false) {
        setState((prev) => ({
          ...prev,
          doorUnlockMessage: 'Accès verrouillé — Paiement en retard',
          doorUnlockIsError: true,
        }));
        return;
      }
      await unlockDeviceById(
        matchedDevice.id,
        getDeviceDisplayName(matchedDevice),
        'open-relay',
        matchedDevice.relayNum ?? 1
      );
    } else if (camera && camera.deviceId > 0) {
      await unlockDeviceById(
        camera.deviceId,
        getCameraDisplayName(camera),
        'open-relay',
        1
      );
    }
  }, [derived.doorDevices, derived.selectedCamera, derived.selectedDoorDevice, unlockDeviceById]);

  const unlockElevator = useCallback(async () => {
    const elevator = derived.selectedElevatorDevice;
    if (!elevator || stateRef.current.isElevatorCommandPending) return;
    if (elevator.canUnlock === false) {
      setState((prev) => ({
        ...prev,
        elevatorIsError: true,
        elevatorStatusMessage: 'Ascenseur verrouillé — Paiement en retard',
      }));
      return;
    }

    const name = getDeviceDisplayName(elevator);
    setState((prev) => ({
      ...prev,
      isElevatorCommandPending: true,
      elevatorIsError: false,
      elevatorStatusMessage: `Déverrouillage de ${name}...`,
    }));

    const res = await IlicosApiClient.unlockDevice({
      deviceId: elevator.id,
      action: 'unlock-elevator',
      relayNum: elevator.relayNum ?? 1,
    });
    if (res.ok) {
      const msg = res.data.message?.trim() || 'Ascenseur déverrouillé';
      setState((prev) => ({
        ...prev,
        isElevatorCommandPending: false,
        elevatorIsError: false,
        elevatorStatusMessage: msg,
        isReachable: true,
      }));
      appendLog('Déverrouillage Ascenseur', `${name} — ${msg}`, 'ELEVATOR_CALL', true);
    } else if (res.unauthorized) {
      await handleSessionExpired(res.message, res.code);
    } else {
      if (res.code === 'PAYMENT_OVERDUE') applyLocalOverdueLock();
      setState((prev) => ({
        ...prev,
        isElevatorCommandPending: false,
        elevatorIsError: true,
        elevatorStatusMessage: res.message,
      }));
      appendLog('Échec Ascenseur', res.message, 'ELEVATOR_CALL', false);
    }
  }, [appendLog, applyLocalOverdueLock, derived.selectedElevatorDevice, handleSessionExpired]);

  const callElevatorToFloor = useCallback(
    async (floor: string) => {
      const elevator = derived.selectedElevatorDevice;
      if (!elevator || stateRef.current.isElevatorCommandPending) return;
      if (elevator.canUnlock === false) {
        setState((prev) => ({
          ...prev,
          elevatorIsError: true,
          elevatorStatusMessage: 'Ascenseur verrouillé — Paiement en retard',
        }));
        return;
      }

      const name = getDeviceDisplayName(elevator);
      setState((prev) => ({
        ...prev,
        selectedElevatorFloor: floor,
        isElevatorCommandPending: true,
        elevatorIsError: false,
        elevatorStatusMessage: `Appel vers l'étage ${floor}...`,
      }));

      const res = await IlicosApiClient.unlockDevice({
        deviceId: elevator.id,
        action: 'call-elevator',
        relayNum: elevator.relayNum ?? 1,
        floor,
      });
      if (res.ok) {
        const msg = res.data.message?.trim() || `Cabine appelée vers l'étage ${floor}`;
        setState((prev) => ({
          ...prev,
          isElevatorCommandPending: false,
          lastElevatorFloor: floor,
          elevatorIsError: false,
          elevatorStatusMessage: msg,
          isReachable: true,
        }));
        appendLog('Appel Ascenseur', `${name} — Étage ${floor}`, 'ELEVATOR_CALL', true);
      } else if (res.unauthorized) {
        await handleSessionExpired(res.message, res.code);
      } else {
        if (res.code === 'PAYMENT_OVERDUE') applyLocalOverdueLock();
        setState((prev) => ({
          ...prev,
          isElevatorCommandPending: false,
          elevatorIsError: true,
          elevatorStatusMessage: res.message,
        }));
        appendLog('Échec Ascenseur', res.message, 'ELEVATOR_CALL', false);
      }
    },
    [appendLog, applyLocalOverdueLock, derived.selectedElevatorDevice, handleSessionExpired]
  );

  const clearLogs = useCallback(async () => {
    await StorageService.saveAccessLogs([]);
    setState((prev) => ({ ...prev, logs: [] }));
  }, []);

  const setLogsSheetOpen = useCallback((isOpen: boolean) => {
    setState((prev) => ({ ...prev, isLogsSheetOpen: isOpen }));
  }, []);

  const setSettingsOpen = useCallback((isOpen: boolean) => {
    setState((prev) => ({ ...prev, isSettingsOpen: isOpen }));
  }, []);

  const clearMessagesError = useCallback(() => {
    setState((prev) => ({ ...prev, messagesErrorMessage: null }));
  }, []);

  const markMessageAsRead = useCallback(
    async (messageId: number) => {
      setState((prev) => {
        const updated = prev.messages.map((m) =>
          m.id === messageId ? { ...m, isRead: true } : m
        );
        return {
          ...prev,
          messages: updated,
          unreadMessagesCount: updated.filter((m) => !m.isRead).length,
        };
      });
      const res = await IlicosApiClient.markMessageRead(messageId);
      if (!res.ok && res.unauthorized) {
        await handleSessionExpired(res.message, res.code);
      }
    },
    [handleSessionExpired]
  );

  const markAllMessagesAsRead = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => ({ ...m, isRead: true })),
      unreadMessagesCount: 0,
    }));
    const res = await IlicosApiClient.markAllMessagesRead();
    if (!res.ok) {
      if (res.unauthorized) {
        await handleSessionExpired(res.message, res.code);
      } else {
        setState((prev) => ({ ...prev, messagesErrorMessage: res.message }));
      }
    }
  }, [handleSessionExpired]);

  const deleteCommunityMessage = useCallback(
    async (messageId: number) => {
      const res = await IlicosApiClient.deleteCommunityMessage(messageId);
      if (res.ok) {
        setState((prev) => {
          const updated = prev.messages.filter((m) => m.id !== messageId);
          return {
            ...prev,
            messages: updated,
            unreadMessagesCount: updated.filter((m) => !m.isRead).length,
            messagesErrorMessage: null,
          };
        });
      } else if (res.unauthorized) {
        await handleSessionExpired(res.message, res.code);
      } else {
        setState((prev) => ({ ...prev, messagesErrorMessage: res.message }));
      }
    },
    [handleSessionExpired]
  );

  const dismissMustChangePasswordPrompt = useCallback(() => {
    setState((prev) => ({ ...prev, isMustChangePasswordPromptVisible: false }));
  }, []);

  const openChangePasswordDialog = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isChangePasswordDialogOpen: true,
      isMustChangePasswordPromptVisible: false,
      changePasswordError: null,
      changePasswordSuccessMessage: null,
    }));
  }, []);

  const dismissChangePasswordDialog = useCallback(() => {
    if (stateRef.current.isChangingPassword) return;
    setState((prev) => ({
      ...prev,
      isChangePasswordDialogOpen: false,
      changePasswordError: null,
      changePasswordSuccessMessage: null,
    }));
  }, []);

  const clearChangePasswordError = useCallback(() => {
    setState((prev) => ({ ...prev, changePasswordError: null }));
  }, []);

  const submitChangePassword = useCallback(
    async (currentPassword: string, newPassword: string, confirmPassword: string) => {
      if (stateRef.current.isChangingPassword) return;
      if (!currentPassword) {
        setState((prev) => ({
          ...prev,
          changePasswordError: 'Veuillez saisir votre mot de passe actuel.',
        }));
        return;
      }
      if (newPassword.length < 4) {
        setState((prev) => ({
          ...prev,
          changePasswordError: 'Le nouveau mot de passe doit contenir au moins 4 caractères.',
        }));
        return;
      }
      if (newPassword !== confirmPassword) {
        setState((prev) => ({
          ...prev,
          changePasswordError: 'La confirmation ne correspond pas au nouveau mot de passe.',
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isChangingPassword: true,
        changePasswordError: null,
        changePasswordSuccessMessage: null,
      }));

      const res = await IlicosApiClient.changePassword(currentPassword, newPassword);
      if (!res.ok) {
        if (res.unauthorized) {
          await handleSessionExpired(res.message, res.code);
          return;
        }
        setState((prev) => ({
          ...prev,
          isChangingPassword: false,
          changePasswordError: res.message,
        }));
        return;
      }

      const nextMustChange = Boolean(res.data.mustChangePassword);
      const currentState = stateRef.current;
      let updatedResidentData = currentState.residentData;
      if (updatedResidentData?.resident) {
        updatedResidentData = {
          ...updatedResidentData,
          resident: {
            ...updatedResidentData.resident,
            mustChangePassword: nextMustChange,
            familyMember: updatedResidentData.resident.familyMember
              ? {
                  ...updatedResidentData.resident.familyMember,
                  mustChangePassword: nextMustChange,
                }
              : undefined,
          },
        };
        await StorageService.updateCachedResidentData(updatedResidentData);
      }

      if (currentState.rememberCredentials && currentState.lastLoginUsername) {
        await StorageService.saveLoginCredentials(
          currentState.lastLoginUsername,
          newPassword,
          true
        );
      }

      setState((prev) => ({
        ...prev,
        isChangingPassword: false,
        mustChangePassword: nextMustChange,
        isMustChangePasswordPromptVisible: false,
        residentData: updatedResidentData ?? prev.residentData,
        lastLoginPassword: prev.rememberCredentials ? newPassword : prev.lastLoginPassword,
        changePasswordError: null,
        changePasswordSuccessMessage: 'Mot de passe mis à jour avec succès.',
      }));
      appendLog('Sécurité', 'Mot de passe modifié avec succès', 'SYSTEM');
    },
    [appendLog, handleSessionExpired]
  );

  const value = useMemo<IlicosContextValue>(
    () => ({
      state,
      derived,
      openChangeServerDialog,
      dismissChangeServerDialog,
      clearServerCheckError,
      verifyAndSaveServerUrl,
      clearLoginError,
      dismissSessionReplacedAlert,
      login,
      logout,
      refreshResidentData,
      selectTab,
      selectSection,
      selectCamera,
      selectDoorDevice,
      selectElevatorDevice,
      selectElevatorFloor,
      toggleLiveStream,
      fetchSnapshot,
      quickUnlockMatchedCameraDoor,
      unlockSelectedDoor,
      unlockElevator,
      callElevatorToFloor,
      clearLogs,
      setLogsSheetOpen,
      setSettingsOpen,
      refreshCommunityMessages,
      clearMessagesError,
      markMessageAsRead,
      markAllMessagesAsRead,
      deleteCommunityMessage,
      dismissMustChangePasswordPrompt,
      openChangePasswordDialog,
      dismissChangePasswordDialog,
      clearChangePasswordError,
      submitChangePassword,
    }),
    [
      state,
      derived,
      openChangeServerDialog,
      dismissChangeServerDialog,
      clearServerCheckError,
      verifyAndSaveServerUrl,
      clearLoginError,
      dismissSessionReplacedAlert,
      login,
      logout,
      refreshResidentData,
      selectTab,
      selectSection,
      selectCamera,
      selectDoorDevice,
      selectElevatorDevice,
      selectElevatorFloor,
      toggleLiveStream,
      fetchSnapshot,
      quickUnlockMatchedCameraDoor,
      unlockSelectedDoor,
      unlockElevator,
      callElevatorToFloor,
      clearLogs,
      setLogsSheetOpen,
      setSettingsOpen,
      refreshCommunityMessages,
      clearMessagesError,
      markMessageAsRead,
      markAllMessagesAsRead,
      deleteCommunityMessage,
      dismissMustChangePasswordPrompt,
      openChangePasswordDialog,
      dismissChangePasswordDialog,
      clearChangePasswordError,
      submitChangePassword,
    ]
  );

  return <IlicosAppContext.Provider value={value}>{children}</IlicosAppContext.Provider>;
};

export function useIlicosApp(): IlicosContextValue {
  const ctx = useContext(IlicosAppContext);
  if (!ctx) throw new Error('useIlicosApp must be used inside IlicosAppProvider');
  return ctx;
}
