import { describe, expect, it } from 'vitest';
import { prepareBiometricEntry } from '@/lib/biometric-entry';

describe('Biometric entry preparation', () => {
  it('never claims authentication when a compatible device is detected', async () => {
    expect((await prepareBiometricEntry({ secure: true, isPlatformAuthenticatorAvailable: async () => true })).status).toBe('not-configured');
  });
  it('handles devices without platform authentication', async () => {
    expect((await prepareBiometricEntry({ secure: true, isPlatformAuthenticatorAvailable: async () => false })).status).toBe('unsupported');
  });
  it('handles insecure browsers without probing authentication', async () => {
    expect((await prepareBiometricEntry({ secure: false })).status).toBe('unsupported');
  });
  it('handles compatibility detection errors', async () => {
    expect((await prepareBiometricEntry({ secure: true, isPlatformAuthenticatorAvailable: async () => { throw new Error('Unavailable'); } })).status).toBe('error');
  });
});