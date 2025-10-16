import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation, Position } from '@capacitor/geolocation';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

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
      const permissions = await Camera.checkPermissions();
      
      // Check if we need to request camera permission (for camera source)
      const needsCameraPermission = source === 'camera' && 
                                     (permissions.camera === 'denied' || 
                                      permissions.camera === 'prompt' || 
                                      permissions.camera === 'prompt-with-rationale');
      
      // Check if we need to request photos permission (for both sources)
      const needsPhotosPermission = permissions.photos === 'denied' || 
                                     permissions.photos === 'prompt' ||
                                     permissions.photos === 'prompt-with-rationale';
      
      if (needsCameraPermission || needsPhotosPermission) {
        const requested = await Camera.requestPermissions();
        
        if (source === 'camera' && requested.camera === 'denied') {
          console.error('Camera permission denied - camera:', requested.camera);
          return null;
        }
        
        // iOS can return 'limited' for partial photo library access - accept it
        if (requested.photos === 'denied') {
          console.error('Photos permission denied - photos:', requested.photos);
          return null;
        }
      }
      
      // Request READ_MEDIA permissions for Android 13+ (API 33+)
      try {
        const fsPermissions = await Filesystem.checkPermissions();
        if (fsPermissions.publicStorage === 'denied' || 
            fsPermissions.publicStorage === 'prompt' ||
            fsPermissions.publicStorage === 'prompt-with-rationale') {
          await Filesystem.requestPermissions();
        }
      } catch (err) {
        // Filesystem permissions may not be available on all platforms
        console.log('Filesystem permissions not available or not needed');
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
      const permissions = await Geolocation.checkPermissions();
      
      // Need to request if BOTH location and coarseLocation are not granted
      const locationNotGranted = permissions.location === 'denied' || 
                                  permissions.location === 'prompt' ||
                                  permissions.location === 'prompt-with-rationale';
      const coarseLocationNotGranted = permissions.coarseLocation === 'denied' || 
                                        permissions.coarseLocation === 'prompt' ||
                                        permissions.coarseLocation === 'prompt-with-rationale';
      
      const needsLocationPermission = locationNotGranted && coarseLocationNotGranted;
      
      if (needsLocationPermission) {
        const requested = await Geolocation.requestPermissions();
        
        // Fail only if BOTH are denied after request
        if (requested.location === 'denied' && requested.coarseLocation === 'denied') {
          console.error('Geolocation permissions denied - location:', requested.location, 'coarseLocation:', requested.coarseLocation);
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
      const permissions = await Geolocation.checkPermissions();
      
      // Need to request if BOTH location and coarseLocation are not granted
      const locationNotGranted = permissions.location === 'denied' || 
                                  permissions.location === 'prompt' ||
                                  permissions.location === 'prompt-with-rationale';
      const coarseLocationNotGranted = permissions.coarseLocation === 'denied' || 
                                        permissions.coarseLocation === 'prompt' ||
                                        permissions.coarseLocation === 'prompt-with-rationale';
      
      const needsLocationPermission = locationNotGranted && coarseLocationNotGranted;
      
      if (needsLocationPermission) {
        const requested = await Geolocation.requestPermissions();
        
        // Fail only if BOTH are denied after request
        if (requested.location === 'denied' && requested.coarseLocation === 'denied') {
          throw new Error(`Geolocation permissions denied - location: ${requested.location}, coarseLocation: ${requested.coarseLocation}`);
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
  const { isNative } = getPlatformInfo();
  
  if (isNative) {
    try {
      // Request storage permissions BEFORE attempting to save file
      try {
        const fsPermissions = await Filesystem.checkPermissions();
        if (fsPermissions.publicStorage === 'denied' || 
            fsPermissions.publicStorage === 'prompt' ||
            fsPermissions.publicStorage === 'prompt-with-rationale') {
          const requested = await Filesystem.requestPermissions();
          if (requested.publicStorage === 'denied') {
            console.error('Storage permission denied');
            return false;
          }
        }
      } catch (permErr) {
        console.log('Filesystem permissions check not available, attempting save anyway');
      }
      
      const reader = new FileReader();
      
      return new Promise<boolean>((resolve) => {
        reader.onloadend = async () => {
          try {
            const base64Data = (reader.result as string).split(',')[1];
            
            const result = await Filesystem.writeFile({
              path: fileName,
              data: base64Data,
              directory: Directory.Documents,
              recursive: true
            });
            
            console.log('File saved to:', result.uri);
            resolve(true);
          } catch (error) {
            console.error('Error saving file:', error);
            resolve(false);
          }
        };
        
        reader.onerror = () => {
          console.error('Error reading blob');
          resolve(false);
        };
        
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error downloading file on native:', error);
      return false;
    }
  }
  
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
    console.error('Error checking camera permissions:', error);
  }

  try {
    const locationPermission = await Geolocation.checkPermissions();
    if (locationPermission.location === 'granted' || locationPermission.coarseLocation === 'granted') {
      results.location = true;
    } else {
      const requested = await Geolocation.requestPermissions();
      results.location = requested.location === 'granted' || requested.coarseLocation === 'granted';
    }
  } catch (error) {
    console.error('Error checking location permissions:', error);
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
