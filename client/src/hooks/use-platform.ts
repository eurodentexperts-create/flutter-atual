export interface PlatformInfo {
  isNative: boolean;
  isWeb: boolean;
  platform: 'web' | 'ios' | 'android';
}

export function usePlatform(): PlatformInfo {
  return {
    isNative: false,
    isWeb: true,
    platform: 'web'
  };
}
