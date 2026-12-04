import { describe, expect, it } from 'vitest';
import { creditDraftSchema, kycDraftSchema, selfieDraftSchema } from '../lib/halisi.contracts';
import { prepareHalisiBoundary } from '../lib/halisi.server';

describe('Halisi integration preparation', () => {
  it('does not report a verified identity without a configured provider', () => {
    expect(prepareHalisiBoundary({}).status).toBe('not_connected');
  });
  it('blocks provider execution even when configuration is supplied without documentation', () => {
    expect(prepareHalisiBoundary({ baseUrl: 'https://example.invalid', apiKey: 'test-only' }).code).toBe('HALISI_CONTRACT_PENDING');
  });
  it('never serializes provider configuration to the caller', () => {
    expect(Object.keys(prepareHalisiBoundary({ baseUrl: 'https://example.invalid', apiKey: 'test-only' })).sort()).toEqual(['code', 'message', 'status']);
  });
  it('requires consent for KYC collection', () => {
    expect(kycDraftSchema.safeParse({ fullName: 'Test', phone: '+243', consent: false }).success).toBe(false);
  });
  it('requires consent for biometric preparation', () => {
    expect(selfieDraftSchema.safeParse({ purpose: 'verification', consent: false }).success).toBe(false);
  });
  it('rejects browser-controlled user identity in biometric input', () => {
    expect(selfieDraftSchema.safeParse({ purpose: 'verification', consent: true, userId: 'another-user' }).success).toBe(false);
  });
  it('rejects a negative credit amount', () => {
    expect(creditDraftSchema.safeParse({ activity: 'culture', purpose: 'Semences', amount: -300, currency: 'USD', monthlyIncome: 200, monthlyExpenses: 120, consent: true }).success).toBe(false);
  });
  it('blocks insecure HTTP, loopback, and metadata URLs in HALISI configuration', () => {
    expect(prepareHalisiBoundary({ baseUrl: 'http://example.invalid', apiKey: 'test-only' }).code).toBe('HALISI_NOT_CONFIGURED');
    expect(prepareHalisiBoundary({ baseUrl: 'https://127.0.0.1:8080', apiKey: 'test-only' }).code).toBe('HALISI_NOT_CONFIGURED');
    expect(prepareHalisiBoundary({ baseUrl: 'https://localhost/api', apiKey: 'test-only' }).code).toBe('HALISI_NOT_CONFIGURED');
    expect(prepareHalisiBoundary({ baseUrl: 'https://169.254.169.254/latest/meta-data/', apiKey: 'test-only' }).code).toBe('HALISI_NOT_CONFIGURED');
  });
});