import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gsa.automotive',
  appName: 'GSA Automotive',
  webDir: 'dist/public',
  server: {
    androidScheme: 'https',
    cleartext: true
  },
  plugins: {
    Camera: {
      saveToGallery: true,
      quality: 90,
      allowEditing: false,
      resultType: 'base64'
    },
    Geolocation: {
      requireAltitude: false
    },
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#3b82f6',
      androidSplashResourceName: 'splash',
      iosSplashResourceName: 'Default'
    }
  },
  ios: {
    contentInset: 'always'
  },
  android: {
    allowMixedContent: true,
    captureInput: true
  }
};

export default config;
