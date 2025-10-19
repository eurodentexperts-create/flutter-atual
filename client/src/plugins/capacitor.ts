import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation, Position } from '@capacitor/geolocation';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export interface PlatformInfo {
  isNative: boolean;
  isWeb: boolean;
  platform: 'ios' | 'android' | 'web';
}

export function getPlatformInfo(): PlatformInfo {
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web';
  
  return {
    isNative,
    isWeb: !isNative,
    platform
  };
}

export interface CameraPhoto {
  base64String?: string;
  dataUrl?: string;
  format: string;
  path?: string;
}

export async function takePicture(
  source: 'camera' | 'gallery' = 'camera'
): Promise<CameraPhoto | null> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      // ALWAYS request permissions on mobile (don't rely on check alone)
      console.log('[Camera] Requesting permissions for source:', source);
      const permissions = await Camera.checkPermissions();
      console.log('[Camera] Current permissions:', permissions);
      
      // Check if permissions are NOT granted
      const cameraNotGranted = source === 'camera' && permissions.camera !== 'granted';
      const photosNotGranted = permissions.photos !== 'granted' && permissions.photos !== 'limited';
      
      // Request permissions if not granted (ALWAYS on first use)
      if (cameraNotGranted || photosNotGranted) {
        console.log('[Camera] Requesting permissions...');
        const requested = await Camera.requestPermissions();
        console.log('[Camera] Permissions after request:', requested);
        
        if (source === 'camera' && requested.camera === 'denied') {
          console.error('[Camera] Camera permission denied');
          alert('Permissão de câmera negada. Por favor, habilite nas configurações do dispositivo.');
          return null;
        }
        
        if (requested.photos === 'denied') {
          console.error('[Camera] Photos permission denied');
          alert('Permissão de galeria negada. Por favor, habilite nas configurações do dispositivo.');
          return null;
        }
      }
      
      // Request storage permissions for Android 13+ (ALWAYS on first use)
      try {
        const fsPermissions = await Filesystem.checkPermissions();
        console.log('[Camera] Filesystem permissions:', fsPermissions);
        
        if (fsPermissions.publicStorage !== 'granted') {
          console.log('[Camera] Requesting filesystem permissions...');
          const fsRequested = await Filesystem.requestPermissions();
          console.log('[Camera] Filesystem permissions after request:', fsRequested);
        }
      } catch (err) {
        console.log('[Camera] Filesystem permissions not available:', err);
      }
      
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos
      });

      return {
        base64String: image.base64String,
        dataUrl: `data:image/${image.format};base64,${image.base64String}`,
        format: image.format,
        path: image.path
      };
    } catch (error) {
      console.error('Error taking picture with native camera:', error);
      return null;
    }
  }
  
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (source === 'camera') {
      input.capture = 'environment';
    }
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        resolve(null);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        
        resolve({
          base64String: base64,
          dataUrl: result,
          format: file.type.split('/')[1] || 'jpeg'
        });
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };
    
    input.click();
  });
}

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  altitudeAccuracy?: number;
  heading?: number;
  speed?: number;
}

export async function getCurrentPosition(): Promise<LocationCoordinates | null> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      // ALWAYS check and request location permissions on mobile
      console.log('[Location] Checking location permissions...');
      const permissions = await Geolocation.checkPermissions();
      console.log('[Location] Current permissions:', permissions);
      
      // Check if NEITHER location nor coarseLocation is granted
      const locationNotGranted = permissions.location !== 'granted';
      const coarseLocationNotGranted = permissions.coarseLocation !== 'granted';
      
      // Request if at least one is not granted (ALWAYS on first use)
      if (locationNotGranted && coarseLocationNotGranted) {
        console.log('[Location] No location permissions granted, requesting...');
        const requested = await Geolocation.requestPermissions();
        console.log('[Location] Permissions after request:', requested);
        
        // Fail only if BOTH are denied after request
        if (requested.location === 'denied' && requested.coarseLocation === 'denied') {
          console.error('[Location] All location permissions denied');
          alert('Permissão de localização negada. Por favor, habilite nas configurações do dispositivo.');
          return null;
        }
      }
      
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude ?? undefined,
        altitudeAccuracy: position.coords.altitudeAccuracy ?? undefined,
        heading: position.coords.heading ?? undefined,
        speed: position.coords.speed ?? undefined
      };
    } catch (error) {
      console.error('Error getting native geolocation:', error);
      return null;
    }
  }
  
  if (!navigator.geolocation) {
    console.error('Geolocation not supported in this browser');
    return null;
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          altitude: position.coords.altitude ?? undefined,
          altitudeAccuracy: position.coords.altitudeAccuracy ?? undefined,
          heading: position.coords.heading ?? undefined,
          speed: position.coords.speed ?? undefined
        });
      },
      (error) => {
        console.error('Error getting browser geolocation:', error);
        resolve(null);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  });
}

export async function watchPosition(
  callback: (position: LocationCoordinates | null) => void
): Promise<string | number> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      // ALWAYS check and request location permissions on mobile
      console.log('[WatchLocation] Checking location permissions...');
      const permissions = await Geolocation.checkPermissions();
      console.log('[WatchLocation] Current permissions:', permissions);
      
      // Check if NEITHER location nor coarseLocation is granted
      const locationNotGranted = permissions.location !== 'granted';
      const coarseLocationNotGranted = permissions.coarseLocation !== 'granted';
      
      // Request if at least one is not granted (ALWAYS on first use)
      if (locationNotGranted && coarseLocationNotGranted) {
        console.log('[WatchLocation] No location permissions granted, requesting...');
        const requested = await Geolocation.requestPermissions();
        console.log('[WatchLocation] Permissions after request:', requested);
        
        // Fail only if BOTH are denied after request
        if (requested.location === 'denied' && requested.coarseLocation === 'denied') {
          console.error('[WatchLocation] All location permissions denied');
          throw new Error('Permissão de localização negada');
        }
      }
      
      const watchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        },
        (position, error) => {
          if (error) {
            console.error('Error watching native position:', error);
            callback(null);
            return;
          }

          if (position) {
            callback({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              altitude: position.coords.altitude ?? undefined,
              altitudeAccuracy: position.coords.altitudeAccuracy ?? undefined,
              heading: position.coords.heading ?? undefined,
              speed: position.coords.speed ?? undefined
            });
          }
        }
      );

      return watchId;
    } catch (error) {
      console.error('Error setting up native position watch:', error);
      throw error;
    }
  }
  
  if (!navigator.geolocation) {
    throw new Error('Geolocation not supported in this browser');
  }

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      callback({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude ?? undefined,
        altitudeAccuracy: position.coords.altitudeAccuracy ?? undefined,
        heading: position.coords.heading ?? undefined,
        speed: position.coords.speed ?? undefined
      });
    },
    (error) => {
      console.error('Error watching browser position:', error);
      callback(null);
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  );

  return watchId;
}

export async function clearWatch(watchId: string | number): Promise<void> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    await Geolocation.clearWatch({ id: watchId as string });
  } else {
    navigator.geolocation.clearWatch(watchId as number);
  }
}

export interface StorageItem {
  path: string;
  data: string;
  encoding?: 'utf8' | 'base64';
}

export async function writeFile(
  fileName: string,
  data: string,
  encoding: 'utf8' | 'base64' = 'utf8'
): Promise<boolean> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      await Filesystem.writeFile({
        path: fileName,
        data: data,
        directory: Directory.Data,
        encoding: encoding === 'utf8' ? Encoding.UTF8 : undefined
      });
      return true;
    } catch (error) {
      console.error('Error writing native file:', error);
      return false;
    }
  }
  
  try {
    localStorage.setItem(fileName, data);
    return true;
  } catch (error) {
    console.error('Error writing to localStorage:', error);
    return false;
  }
}

export async function readFile(
  fileName: string,
  encoding: 'utf8' | 'base64' = 'utf8'
): Promise<string | null> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      const result = await Filesystem.readFile({
        path: fileName,
        directory: Directory.Data,
        encoding: encoding === 'utf8' ? Encoding.UTF8 : undefined
      });
      return result.data as string;
    } catch (error) {
      console.error('Error reading native file:', error);
      return null;
    }
  }
  
  try {
    return localStorage.getItem(fileName);
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return null;
  }
}

export async function deleteFile(fileName: string): Promise<boolean> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      await Filesystem.deleteFile({
        path: fileName,
        directory: Directory.Data
      });
      return true;
    } catch (error) {
      console.error('Error deleting native file:', error);
      return false;
    }
  }
  
  try {
    localStorage.removeItem(fileName);
    return true;
  } catch (error) {
    console.error('Error removing from localStorage:', error);
    return false;
  }
}

export async function fileExists(fileName: string): Promise<boolean> {
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      await Filesystem.stat({
        path: fileName,
        directory: Directory.Data
      });
      return true;
    } catch {
      return false;
    }
  }
  
  return localStorage.getItem(fileName) !== null;
}

export interface DownloadFileOptions {
  blob: Blob;
  fileName: string;
  mimeType?: string;
}

export async function downloadFile({ blob, fileName, mimeType }: DownloadFileOptions): Promise<boolean> {
  const { isNative, platform } = getPlatformInfo();
  
  if (isNative) {
    try {
      console.log('[Download] Starting native download for:', fileName);
      
      const reader = new FileReader();
      
      return new Promise<boolean>((resolve) => {
        reader.onloadend = async () => {
          try {
            const base64Data = (reader.result as string).split(',')[1];
            
            // Step 1: Save to app cache (NO permissions needed - works on ALL Android versions)
            console.log('[Download] Saving file to cache directory (no permissions needed)...');
            const result = await Filesystem.writeFile({
              path: fileName,
              data: base64Data,
              directory: Directory.Cache, // Cache dir = no permissions needed
              recursive: true
            });
            
            console.log('[Download] File saved to cache:', result.uri);
            
            // Step 2: Use Share API to let user save where they want (Android 13+ compatible)
            console.log('[Download] Opening share dialog...');
            
            try {
              await Share.share({
                title: 'Salvar PDF',
                text: `Arquivo: ${fileName}`,
                url: result.uri,
                dialogTitle: 'Salvar arquivo em...'
              });
              
              console.log('[Download] Share dialog opened successfully');
              resolve(true);
            } catch (shareError: any) {
              // User canceled share - file still in cache
              if (shareError?.message?.includes('canceled') || shareError?.message?.includes('cancelled')) {
                console.log('[Download] User canceled share, file remains in cache');
                alert(`Arquivo salvo temporariamente em:\n${result.uri}\n\nUse o botão compartilhar novamente para salvar permanentemente.`);
                resolve(true);
              } else {
                console.error('[Download] Share error:', shareError);
                alert(`Arquivo salvo em:\n${result.uri}\n\nErro ao compartilhar: ${shareError?.message || 'Desconhecido'}`);
                resolve(true); // Still success - file is saved in cache
              }
            }
          } catch (error) {
            console.error('[Download] Error saving file:', error);
            alert(`Erro ao salvar arquivo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
            resolve(false);
          }
        };
        
        reader.onerror = () => {
          console.error('[Download] Error reading blob');
          alert('Erro ao ler arquivo para download');
          resolve(false);
        };
        
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('[Download] Error downloading file on native:', error);
      alert(`Erro no download: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
      return false;
    }
  }
  
  // Web download (unchanged)
  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error('Error downloading file on web:', error);
    return false;
  }
}

export async function requestPermissions(): Promise<{
  camera: boolean;
  location: boolean;
  storage: boolean;
}> {
  const { isNative } = getPlatformInfo();
  
  if (!isNative) {
    return {
      camera: true,
      location: true,
      storage: true
    };
  }

  const results = {
    camera: false,
    location: false,
    storage: true
  };

  try {
    const cameraPermission = await Camera.checkPermissions();
    if (cameraPermission.camera === 'granted' || cameraPermission.photos === 'granted') {
      results.camera = true;
    } else {
      const requested = await Camera.requestPermissions();
      results.camera = requested.camera === 'granted' || requested.photos === 'granted';
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('Error checking camera permissions:', errorMsg);
    console.error('Camera permission error details:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
  }

  try {
    const locationPermission = await Geolocation.checkPermissions();
    console.log('[Permissions] Location permissions check result:', locationPermission);
    
    if (locationPermission.location === 'granted' || locationPermission.coarseLocation === 'granted') {
      results.location = true;
    } else {
      console.log('[Permissions] Requesting location permissions...');
      const requested = await Geolocation.requestPermissions();
      console.log('[Permissions] Location permissions after request:', requested);
      results.location = requested.location === 'granted' || requested.coarseLocation === 'granted';
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('Error checking location permissions:', errorMsg);
    console.error('Location permission error details:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
  }

  return results;
}

export default {
  getPlatformInfo,
  takePicture,
  getCurrentPosition,
  watchPosition,
  clearWatch,
  writeFile,
  readFile,
  deleteFile,
  fileExists,
  downloadFile,
  requestPermissions
};
