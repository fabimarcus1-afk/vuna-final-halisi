import { z } from 'zod';

// Internal application contracts, NOT the undocumented Halisi wire format.
const consent = z.literal(true);
export const kycDraftSchema = z.object({
  fullName: z.string().trim().min(1).max(200),
  phone: z.string().trim().min(1).max(40),
  consent,
}).strict();
export const selfieDraftSchema = z.object({
  purpose: z.enum(['enrollment', 'verification']),
  consent,
}).strict();
// No biometric payload is accepted until Halisi documents secure upload/liveness.
export const creditDraftSchema = z.object({
  activity: z.enum(['culture', 'elevage', 'mixte']),
  purpose: z.string().trim().min(1).max(2000),
  amount: z.number().finite().positive(),
  currency: z.string().trim().length(3),
  monthlyIncome: z.number().finite().nonnegative(),
  monthlyExpenses: z.number().finite().nonnegative(),
  consent,
}).strict();
export type HalisiPreparationResult = {
  status: 'not_connected';
  code: 'HALISI_NOT_CONFIGURED' | 'HALISI_CONTRACT_PENDING';
  message: string;
};