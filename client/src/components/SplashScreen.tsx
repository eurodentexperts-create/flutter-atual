import { useEffect, useState } from 'react';
import logoUrl from '@assets/euro-dent-logo.png';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = 8000; // 8 seconds
    const interval = 50; // Update every 50ms
    const steps = duration / interval;
    const increment = 100 / steps;

    let currentProgress = 0;
    const timer = setInterval(() => {
      currentProgress += increment;
      if (currentProgress >= 100) {
        clearInterval(timer);
        setProgress(100);
        setTimeout(() => {
          onComplete();
        }, 300);
      } else {
        setProgress(currentProgress);
      }
    }, interval);

    return () => clearInterval(timer);
  }, [onComplete]);

  const logoScale = 0.5 + (progress / 100) * 0.5;
  const logoOpacity = Math.min(progress / 30, 1);
  const textOpacity = Math.max((progress - 40) / 60, 0);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950">
      <div className="flex flex-col items-center space-y-8">
        <div
          className="transition-all duration-300 ease-out"
          style={{
            transform: `scale(${logoScale})`,
            opacity: logoOpacity,
          }}
        >
          <img
            src={logoUrl}
            alt="Euro Dent Experts"
            className="w-80 h-80 object-contain drop-shadow-2xl"
            style={{
              mixBlendMode: 'screen',
              filter: 'brightness(1.2) contrast(1.15) saturate(1.1)'
            }}
          />
        </div>

        <div
          className="text-center transition-opacity duration-500"
          style={{ opacity: textOpacity }}
        >
          <h1 className="text-4xl font-bold text-white mb-2">
            Euro Dent Experts
          </h1>
          <p className="text-blue-200 text-lg">
            Gestão de Serviços Automotivos
          </p>
        </div>

        <div className="w-64 mt-8" style={{ opacity: textOpacity }}>
          <div className="h-1 bg-blue-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-400 to-blue-300 transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div
        className="absolute bottom-8 text-blue-300 text-sm"
        style={{ opacity: textOpacity }}
      >
        Carregando...
      </div>
    </div>
  );
}
