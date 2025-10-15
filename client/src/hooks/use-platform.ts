import { useState, useEffect } from 'react';
import { getPlatformInfo, type PlatformInfo } from '@/plugins/capacitor';

export function usePlatform(): PlatformInfo {
  const [platform, setPlatform] = useState<PlatformInfo>({
    isNative: false,
    isWeb: true,
    platform: 'web'
  });

  useEffect(() => {
    setPlatform(getPlatformInfo());
  }, []);

  return platform;
}
