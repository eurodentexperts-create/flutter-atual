import { useState } from 'react';
import { takePicture, type CameraPhoto } from '@/plugins/capacitor';

export function useCamera() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const capturePhoto = async (source: 'camera' | 'gallery' = 'camera'): Promise<CameraPhoto | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const photo = await takePicture(source);
      
      if (!photo) {
        setError('Failed to capture photo');
        return null;
      }

      return photo;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      console.error('Error capturing photo:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    capturePhoto,
    isLoading,
    error
  };
}
