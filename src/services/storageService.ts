import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AccessLog, ResidentDataResponse } from '../models/ilicosModels';

const KEYS = {
  SERVER_BASE_URL: 'ilicos_server_base_url',
  LAST_SERVER_URL: 'ilicos_last_server_url',
  AUTH_TOKEN: 'ilicos_auth_token',
  CACHED_RESIDENT_DATA: 'ilicos_cached_resident_data',
  LAST_LOGIN_USERNAME: 'ilicos_last_login_username',
  LAST_LOGIN_PASSWORD: 'ilicos_last_login_password',
  REMEMBER_CREDENTIALS: 'ilicos_remember_credentials',
  DEVICE_ID: 'ilicos_device_id',
  ACCESS_LOGS: 'ilicos_access_logs',
} as const;

export interface LoadedSession {
  serverBaseUrl: string | null;
  lastServerUrl: string | null;
  authToken: string | null;
  cachedResidentData: ResidentDataResponse | null;
  lastLoginUsername: string | null;
  lastLoginPassword: string | null;
  rememberCredentials: boolean;
  accessLogs: AccessLog[];
}

function generateUuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

let inMemoryServerUrl: string | null = null;
let inMemoryAuthToken: string | null = null;
let inMemoryDeviceId: string | null = null;

export const StorageService = {
  getServerBaseUrlSync(): string | null {
    return inMemoryServerUrl;
  },

  getAuthTokenSync(): string | null {
    return inMemoryAuthToken;
  },

  getDeviceName(): string {
    const deviceName = Constants.deviceName?.trim();
    if (deviceName) return deviceName;
    if (Platform.OS === 'ios') return 'iPhone';
    return 'Mobile Device';
  },

  async getOrCreateDeviceId(): Promise<string> {
    if (inMemoryDeviceId) return inMemoryDeviceId;
    try {
      const existing = await SecureStore.getItemAsync(KEYS.DEVICE_ID);
      if (existing && existing.trim()) {
        inMemoryDeviceId = existing;
        return existing;
      }
    } catch {
      // Fallback to AsyncStorage if SecureStore unavailable (e.g. web preview)
      const fallback = await AsyncStorage.getItem(KEYS.DEVICE_ID);
      if (fallback && fallback.trim()) {
        inMemoryDeviceId = fallback;
        return fallback;
      }
    }

    const generated = generateUuidV4();
    inMemoryDeviceId = generated;
    try {
      await SecureStore.setItemAsync(KEYS.DEVICE_ID, generated);
    } catch {
      await AsyncStorage.setItem(KEYS.DEVICE_ID, generated);
    }
    return generated;
  },

  async loadSession(): Promise<LoadedSession> {
    const [
      storedUrl,
      lastUrl,
      cachedJson,
      rememberRaw,
      savedUsername,
      logsJson,
    ] = await Promise.all([
      AsyncStorage.getItem(KEYS.SERVER_BASE_URL),
      AsyncStorage.getItem(KEYS.LAST_SERVER_URL),
      AsyncStorage.getItem(KEYS.CACHED_RESIDENT_DATA),
      AsyncStorage.getItem(KEYS.REMEMBER_CREDENTIALS),
      AsyncStorage.getItem(KEYS.LAST_LOGIN_USERNAME),
      AsyncStorage.getItem(KEYS.ACCESS_LOGS),
    ]);

    let token: string | null = null;
    let savedPassword: string | null = null;
    try {
      token = await SecureStore.getItemAsync(KEYS.AUTH_TOKEN);
      savedPassword = await SecureStore.getItemAsync(KEYS.LAST_LOGIN_PASSWORD);
    } catch {
      token = await AsyncStorage.getItem(KEYS.AUTH_TOKEN);
      savedPassword = await AsyncStorage.getItem(KEYS.LAST_LOGIN_PASSWORD);
    }

    const cleanUrl = storedUrl?.trim() || null;
    const cleanLastUrl = lastUrl?.trim() || cleanUrl;
    const cleanToken = token?.trim() || null;
    const rememberCredentials = rememberRaw === null ? true : rememberRaw === 'true';

    let cachedResidentData: ResidentDataResponse | null = null;
    if (cachedJson) {
      try {
        cachedResidentData = JSON.parse(cachedJson) as ResidentDataResponse;
      } catch {
        cachedResidentData = null;
      }
    }

    let accessLogs: AccessLog[] = [];
    if (logsJson) {
      try {
        const parsed = JSON.parse(logsJson);
        if (Array.isArray(parsed)) {
          accessLogs = parsed;
        }
      } catch {
        accessLogs = [];
      }
    }

    inMemoryServerUrl = cleanUrl;
    inMemoryAuthToken = cleanToken;

    return {
      serverBaseUrl: cleanUrl,
      lastServerUrl: cleanLastUrl,
      authToken: cleanToken,
      cachedResidentData,
      lastLoginUsername: rememberCredentials ? savedUsername?.trim() || null : null,
      lastLoginPassword: rememberCredentials ? savedPassword || null : null,
      rememberCredentials,
      accessLogs,
    };
  },

  async saveLastServerUrl(serverUrl: string): Promise<void> {
    const cleaned = serverUrl.trim();
    if (!cleaned) return;
    await AsyncStorage.setItem(KEYS.LAST_SERVER_URL, cleaned);
  },

  async saveServerBaseUrl(normalizedUrl: string): Promise<void> {
    inMemoryServerUrl = normalizedUrl;
    await Promise.all([
      AsyncStorage.setItem(KEYS.SERVER_BASE_URL, normalizedUrl),
      AsyncStorage.setItem(KEYS.LAST_SERVER_URL, normalizedUrl),
    ]);
  },

  async saveAuthSession(token: string, residentData?: ResidentDataResponse | null): Promise<void> {
    inMemoryAuthToken = token;
    try {
      await SecureStore.setItemAsync(KEYS.AUTH_TOKEN, token);
    } catch {
      await AsyncStorage.setItem(KEYS.AUTH_TOKEN, token);
    }
    if (residentData) {
      await AsyncStorage.setItem(KEYS.CACHED_RESIDENT_DATA, JSON.stringify(residentData));
    }
  },

  async saveLoginCredentials(username: string, password: string, remember: boolean): Promise<void> {
    await AsyncStorage.setItem(KEYS.REMEMBER_CREDENTIALS, remember ? 'true' : 'false');
    if (remember) {
      await AsyncStorage.setItem(KEYS.LAST_LOGIN_USERNAME, username.trim());
      try {
        await SecureStore.setItemAsync(KEYS.LAST_LOGIN_PASSWORD, password);
      } catch {
        await AsyncStorage.setItem(KEYS.LAST_LOGIN_PASSWORD, password);
      }
    } else {
      await AsyncStorage.removeItem(KEYS.LAST_LOGIN_USERNAME);
      try {
        await SecureStore.deleteItemAsync(KEYS.LAST_LOGIN_PASSWORD);
      } catch {
        await AsyncStorage.removeItem(KEYS.LAST_LOGIN_PASSWORD);
      }
    }
  },

  async updateCachedResidentData(residentData: ResidentDataResponse): Promise<void> {
    await AsyncStorage.setItem(KEYS.CACHED_RESIDENT_DATA, JSON.stringify(residentData));
  },

  async clearAuthSession(): Promise<void> {
    inMemoryAuthToken = null;
    await AsyncStorage.removeItem(KEYS.CACHED_RESIDENT_DATA);
    try {
      await SecureStore.deleteItemAsync(KEYS.AUTH_TOKEN);
    } catch {
      await AsyncStorage.removeItem(KEYS.AUTH_TOKEN);
    }
  },

  async saveAccessLogs(logs: AccessLog[]): Promise<void> {
    await AsyncStorage.setItem(KEYS.ACCESS_LOGS, JSON.stringify(logs.slice(0, 200)));
  },
};
