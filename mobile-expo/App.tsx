import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewProps } from 'react-native-webview';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const DEFAULT_APP_URL =
  'https://ais-pre-eiz5sun7hqzd7oqhptfem5-605021228369.europe-west2.run.app';

type WebViewInstance = WebView<Record<string, unknown>>;

function resolveAppUrl(): { url: string; host: string } {
  const raw = (process.env.EXPO_PUBLIC_APP_URL ?? DEFAULT_APP_URL).trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return { url: parsed.toString(), host: parsed.hostname };
    }
  } catch {
    // Fallback to default HTTPS backend URL
  }
  const fallback = new URL(DEFAULT_APP_URL);
  return { url: fallback.toString(), host: fallback.hostname };
}

function isAllowedInWebView(targetUrl: string, appHost: string): boolean {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    return (
      parsed.hostname === appHost ||
      parsed.hostname.endsWith('.supabase.co') ||
      parsed.hostname === 'accounts.google.com' ||
      parsed.hostname.endsWith('.google.com') ||
      parsed.hostname.endsWith('.gstatic.com')
    );
  } catch {
    return false;
  }
}

function VunaMobileShell() {
  const webViewRef = useRef<WebViewInstance>(null);
  const { url: appUrl, host: appHost } = useMemo(() => resolveAppUrl(), []);
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  useEffect(() => {
    const timer = setTimeout(() => {
      void SplashScreen.hideAsync().catch(() => undefined);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (
      Platform.OS === 'android' &&
      cameraPermission &&
      !cameraPermission.granted &&
      cameraPermission.canAskAgain
    ) {
      void requestCameraPermission();
    }
  }, [cameraPermission, requestCameraPermission]);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [canGoBack]);

  const webViewProps: WebViewProps = {
    source: { uri: appUrl },
    style: styles.webView,
    javaScriptEnabled: true,
    domStorageEnabled: true,
    allowsInlineMediaPlayback: true,
    mediaPlaybackRequiresUserAction: false,
    mediaCapturePermissionGrantType: 'grantIfSameHostElseDeny',
    setSupportMultipleWindows: false,
    pullToRefreshEnabled: true,
    onLoadEnd: () => {
      setLoading(false);
      void SplashScreen.hideAsync().catch(() => undefined);
    },
    onError: () => {
      setLoading(false);
      setHasError(true);
      void SplashScreen.hideAsync().catch(() => undefined);
    },
    onHttpError: (event) => {
      if (event.nativeEvent.statusCode >= 500) {
        setLoading(false);
        setHasError(true);
      }
    },
    onNavigationStateChange: (navState) => {
      setCanGoBack(navState.canGoBack);
    },
    onShouldStartLoadWithRequest: (request) => {
      if (request.url === 'about:blank') return true;
      if (isAllowedInWebView(request.url, appHost)) {
        return true;
      }
      if (
        request.url.startsWith('https://') ||
        request.url.startsWith('mailto:') ||
        request.url.startsWith('tel:')
      ) {
        void Linking.openURL(request.url);
      }
      return false;
    },
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style="light" />

      {hasError ? (
        <View style={styles.errorContainer}>
          <Text style={styles.brandTitle}>Vuna Halisi</Text>
          <Text style={styles.errorHeading}>Connexion réseau indisponible</Text>
          <Text style={styles.errorText}>
            Vérifiez votre connexion Internet (Wi-Fi ou données mobiles) puis réessayez d’ouvrir
            votre espace agro-pastoral.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            activeOpacity={0.85}
            onPress={() => {
              setHasError(false);
              setLoading(true);
              webViewRef.current?.reload();
            }}
          >
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.webContainer}>
          <WebView<Record<string, unknown>> ref={webViewRef} {...webViewProps} />

          {loading && (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" color="#ffffff" />
              <Text style={styles.loadingText}>Chargement de Vuna Halisi…</Text>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <VunaMobileShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#104b35',
  },
  webContainer: {
    flex: 1,
    backgroundColor: '#f6f8f5',
  },
  webView: {
    flex: 1,
    backgroundColor: '#f6f8f5',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#104b35',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#104b35',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  brandTitle: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 18,
  },
  errorHeading: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorText: {
    color: '#d8ece2',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: 'center',
  },
  retryButtonText: {
    color: '#104b35',
    fontSize: 15,
    fontWeight: '700',
  },
});
