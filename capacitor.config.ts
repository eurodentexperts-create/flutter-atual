import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.eurodentexperts.app',
  appName: 'Euro Dent Experts',
  webDir: 'dist/public',
  server: {
    androidScheme: 'https',
    cleartext: true
  },
  plugins: {
    CapacitorHttp: {
      enabled: true
    },
    CapacitorSQLite: {
      iosDatabaseLocation: 'Library/CapacitorDatabase',
      iosIsEncryption: false,
      androidIsEncryption: false
    },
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
      launchShowDuration: 0,
      backgroundColor: '#1e40af',
      androidSplashResourceName: 'splash',
      iosSplashResourceName: 'Default',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: true,
      splashImmersive: true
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
