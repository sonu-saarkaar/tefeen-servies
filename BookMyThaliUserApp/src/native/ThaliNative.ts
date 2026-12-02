import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { getDefaultApiUrl } from '../config/env';
import { MealType, ThemeMode } from '../types';

interface NativeAutoTheme {
  mealType: MealType;
  theme: ThemeMode;
  hour: number;
}

interface NativeDeviceInfo {
  model: string;
  manufacturer: string;
  sdkInt: number;
  isEmulator: boolean;
  defaultApiUrl: string;
}

export interface NativeLocationResult {
  latitude: number;
  longitude: number;
  address: string;
}

interface ThaliNativeBridge {
  getAutoMealTheme(): Promise<NativeAutoTheme>;
  getCurrentLocation(): Promise<NativeLocationResult>;
  getStatusBarHeightDp(): Promise<number>;
  getNavBarHeightDp(): Promise<number>;
  applySystemTheme(theme: ThemeMode): void;
  triggerHaptic(kind: 'tap' | 'success' | 'heavy'): void;
  showToast(message: string): void;
  openExternalAppOrStore(packageName: string, playStoreUrl: string): Promise<string>;
  showOrderNotification(orderId: string, title: String, body: string): void;
  saveStorageItem(key: string, value: string): Promise<boolean>;
  getStorageItem(key: string): Promise<string | null>;
  removeStorageItem(key: string): Promise<boolean>;
  getDeviceInfo(): Promise<NativeDeviceInfo>;
}

const nativeModule: Partial<ThaliNativeBridge> | undefined =
  Platform.OS === 'android' ? NativeModules.ThaliNative : undefined;

const memoryFallback = new Map<string, string>();

async function reverseGeocodeFallback(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { 'User-Agent': 'MakeMyThaliApp/1.0' } },
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address;
    if (!addr) return null;
    const city =
      addr.suburb ||
      addr.city_district ||
      addr.town ||
      addr.city ||
      addr.county ||
      addr.state_district;
    const state = addr.state;
    const parts = [city, state].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  } catch {
    return null;
  }
}

export const ThaliNative = {
  async getAutoMealTheme(): Promise<NativeAutoTheme> {
    if (nativeModule?.getAutoMealTheme) {
      try {
        return await nativeModule.getAutoMealTheme();
      } catch {
        // fallback below
      }
    }
    const hour = new Date().getHours();
    const mealType: MealType = hour >= 18 && hour < 23 ? 'dinner' : 'lunch';
    return {
      mealType,
      theme: mealType === 'dinner' ? 'dark' : 'orange',
      hour,
    };
  },

  async fetchUserLocation(): Promise<string | null> {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        ]);
        const ok =
          granted[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] ===
            PermissionsAndroid.RESULTS.GRANTED ||
          granted[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] ===
            PermissionsAndroid.RESULTS.GRANTED;
        if (ok && nativeModule?.getCurrentLocation) {
          const loc = await nativeModule.getCurrentLocation();
          if (loc?.address) {
            const looksLikeCoords = /^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(
              loc.address.trim(),
            );
            if (!looksLikeCoords) {
              return loc.address;
            }
            const pretty = await reverseGeocodeFallback(
              loc.latitude,
              loc.longitude,
            );
            return pretty || loc.address;
          }
        }
      } catch {
        // fall through
      }
    }
    return null;
  },

  applySystemTheme(theme: ThemeMode): void {
    nativeModule?.applySystemTheme?.(theme);
  },

  async getStatusBarHeightDp(): Promise<number> {
    if (nativeModule?.getStatusBarHeightDp) {
      try {
        return await nativeModule.getStatusBarHeightDp();
      } catch {
        // fallback below
      }
    }
    return 32;
  },

  async getNavBarHeightDp(): Promise<number> {
    if (nativeModule?.getNavBarHeightDp) {
      try {
        return await nativeModule.getNavBarHeightDp();
      } catch {
        // fallback below
      }
    }
    return 20;
  },

  triggerHaptic(kind: 'tap' | 'success' | 'heavy' = 'tap'): void {
    nativeModule?.triggerHaptic?.(kind);
  },

  showToast(message: string): void {
    if (nativeModule?.showToast) {
      nativeModule.showToast(message);
    }
  },

  async openBookMyGadi(): Promise<'launched' | 'play_store' | 'browser' | 'failed'> {
    const pkg = 'com.bookmygadi.user';
    const url = 'https://play.google.com/store/apps/details?id=com.bookmygadi.user';
    if (nativeModule?.openExternalAppOrStore) {
      try {
        const res = await nativeModule.openExternalAppOrStore(pkg, url);
        return res as 'launched' | 'play_store' | 'browser';
      } catch {
        return 'failed';
      }
    }
    return 'failed';
  },

  showOrderNotification(orderId: string, title: string, body: string): void {
    nativeModule?.showOrderNotification?.(orderId, title, body);
  },

  async saveStorageItem(key: string, value: string): Promise<void> {
    memoryFallback.set(key, value);
    if (nativeModule?.saveStorageItem) {
      try {
        await nativeModule.saveStorageItem(key, value);
      } catch {
        // ignore native storage failure
      }
    }
  },

  async getStorageItem(key: string): Promise<string | null> {
    if (nativeModule?.getStorageItem) {
      try {
        return await nativeModule.getStorageItem(key);
      } catch {
        // fallback to memory map
      }
    }
    return memoryFallback.get(key) ?? null;
  },

  async removeStorageItem(key: string): Promise<void> {
    memoryFallback.delete(key);
    if (nativeModule?.removeStorageItem) {
      try {
        await nativeModule.removeStorageItem(key);
      } catch {
        // ignore
      }
    }
  },

  async getDeviceInfo(): Promise<NativeDeviceInfo> {
    if (nativeModule?.getDeviceInfo) {
      try {
        return await nativeModule.getDeviceInfo();
      } catch {
        // fallback below
      }
    }
    return {
      model: 'Android Device',
      manufacturer: 'Unknown',
      sdkInt: 34,
      isEmulator: true,
      defaultApiUrl: getDefaultApiUrl(),
    };
  },
};
