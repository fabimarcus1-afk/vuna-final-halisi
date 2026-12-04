export type BiometricEntryResult = {
  status: 'not-configured' | 'unsupported' | 'error';
  message: string;
};

type BiometricEnvironment = {
  secure: boolean;
  isPlatformAuthenticatorAvailable?: (() => Promise<boolean>) | undefined;
};

// Capability detection only. No credential, fingerprint or Halisi request is sent.
// A verified authentication adapter can replace this boundary when integrated.
export async function prepareBiometricEntry(environment: BiometricEnvironment): Promise<BiometricEntryResult> {
  if (!environment.secure || !environment.isPlatformAuthenticatorAvailable) {
    return { status: 'unsupported', message: 'L’accès biométrique n’est pas disponible sur cet appareil ou ce navigateur. Aucune authentification n’a été effectuée.' };
  }
  try {
    if (!await environment.isPlatformAuthenticatorAvailable()) {
      return { status: 'unsupported', message: 'L’accès biométrique n’est pas disponible sur cet appareil ou ce navigateur. Aucune authentification n’a été effectuée.' };
    }
    return { status: 'not-configured', message: 'L’accès biométrique n’est pas encore activé dans Vuna Halisi. Aucune authentification n’a été effectuée.' };
  } catch {
    return { status: 'error', message: 'Impossible de vérifier la compatibilité de cet appareil. Vous pouvez réessayer.' };
  }
}

export function launchBiometricEntry(): Promise<BiometricEntryResult> {
  const credential = window.PublicKeyCredential;
  return prepareBiometricEntry({
    secure: window.isSecureContext,
    isPlatformAuthenticatorAvailable: credential?.isUserVerifyingPlatformAuthenticatorAvailable
      ? () => credential.isUserVerifyingPlatformAuthenticatorAvailable()
      : undefined,
  });
}