import { useState, useEffect, useCallback } from 'react';
import { 
  getCurrentPosition, 
  watchPosition, 
  clearWatch,
  type LocationCoordinates 
} from '@/plugins/capacitor';

export function useGeolocation(watch: boolean = false) {
  const [position, setPosition] = useState<LocationCoordinates | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchPosition = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const coords = await getCurrentPosition();
      
      if (!coords) {
        setError('Failed to get current position');
        return;
      }

      setPosition(coords);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      console.error('Error getting position:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!watch) {
      fetchPosition();
      return;
    }

    let watchId: string | number | null = null;
    
    const startWatching = async () => {
      setIsLoading(true);
      try {
        watchId = await watchPosition((coords) => {
          if (coords) {
            setPosition(coords);
            setError(null);
          } else {
            setError('Failed to get position update');
          }
          setIsLoading(false);
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        console.error('Error watching position:', err);
        setIsLoading(false);
      }
    };

    startWatching();

    return () => {
      if (watchId !== null) {
        clearWatch(watchId).catch(console.error);
      }
    };
  }, [watch, fetchPosition]);

  return {
    position,
    error,
    isLoading,
    refetch: fetchPosition
  };
}
