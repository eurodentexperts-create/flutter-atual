import { useState, useRef, useCallback } from 'react';

export interface CameraPhoto {
  base64String?: string;
  dataUrl: string;
  format: string;
}

export function useCamera() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const capturePhoto = useCallback(async (source: 'camera' | 'gallery' = 'camera'): Promise<CameraPhoto | null> => {
    setIsLoading(true);
    setError(null);

    try {
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        
        if (source === 'camera') {
          input.capture = 'environment';
        }

        input.onchange = async (e: Event) => {
          const target = e.target as HTMLInputElement;
          const file = target.files?.[0];

          if (!file) {
            setError('No file selected');
            setIsLoading(false);
            resolve(null);
            return;
          }

          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result as string;
            const base64String = dataUrl.split(',')[1];
            const format = file.type.split('/')[1] || 'jpeg';

            setIsLoading(false);
            resolve({
              base64String,
              dataUrl,
              format
            });
          };

          reader.onerror = () => {
            setError('Failed to read file');
            setIsLoading(false);
            resolve(null);
          };

          reader.readAsDataURL(file);
        };

        input.oncancel = () => {
          setError('User cancelled');
          setIsLoading(false);
          resolve(null);
        };

        input.click();
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      console.error('Error capturing photo:', err);
      setIsLoading(false);
      return null;
    }
  }, []);

  return {
    capturePhoto,
    isLoading,
    error
  };
}
