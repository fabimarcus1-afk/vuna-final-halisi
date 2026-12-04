import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { creditDraftSchema, kycDraftSchema, selfieDraftSchema } from './halisi.contracts';

// These preparation boundaries authenticate the caller and validate internal
// input. They deliberately do not persist KYC/selfies or contact the provider.
export const prepareHalisiKyc = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => kycDraftSchema.parse(input))
  .handler(async () => {
    const { prepareHalisiBoundary } = await import('./halisi.server');
    return prepareHalisiBoundary({
      baseUrl: process.env['HALISI_BASE_URL'],
      apiKey: process.env['HALISI_API_KEY'],
      clientId: process.env['HALISI_CLIENT_ID'],
      clientSecret: process.env['HALISI_CLIENT_SECRET'],
    });
  });

export const prepareHalisiSelfie = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => selfieDraftSchema.parse(input))
  .handler(async () => {
    const { prepareHalisiBoundary } = await import('./halisi.server');
    return prepareHalisiBoundary({
      baseUrl: process.env['HALISI_BASE_URL'],
      apiKey: process.env['HALISI_API_KEY'],
      clientId: process.env['HALISI_CLIENT_ID'],
      clientSecret: process.env['HALISI_CLIENT_SECRET'],
    });
  });

export const getHalisiStatus = createServerFn({ method: 'GET' }).handler(async () => {
  const { prepareHalisiBoundary } = await import('./halisi.server');
  return prepareHalisiBoundary({
    baseUrl: process.env['HALISI_BASE_URL'],
    apiKey: process.env['HALISI_API_KEY'],
    clientId: process.env['HALISI_CLIENT_ID'],
    clientSecret: process.env['HALISI_CLIENT_SECRET'],
  });
});

export const prepareHalisiMicrocredit = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => creditDraftSchema.parse(input))
  .handler(async () => {
    const { prepareHalisiBoundary } = await import('./halisi.server');
    return prepareHalisiBoundary({
      baseUrl: process.env['HALISI_BASE_URL'],
      apiKey: process.env['HALISI_API_KEY'],
      clientId: process.env['HALISI_CLIENT_ID'],
      clientSecret: process.env['HALISI_CLIENT_SECRET'],
    });
  });