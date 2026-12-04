import { z } from 'zod';
import { creditDraftSchema } from './halisi.contracts';

const safeLanguageSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[\p{L} '-]+$/u, 'Langue invalide.')
  .optional();

export const chatMessageSchema = z
  .object({
    role: z.enum(['user', 'model']),
    text: z.string().trim().min(1).max(4000),
  })
  .strict();

export const agriAssistantInputSchema = z
  .object({
    question: z.string().trim().min(2).max(2000),
    language: safeLanguageSchema,
    history: z.array(chatMessageSchema).max(16).optional(),
  })
  .strict();

export const selfiePreviewInputSchema = z
  .object({
    purpose: z.enum(['enrollment', 'verification']),
    imageBase64: z
      .string()
      .min(4)
      .max(1_600_000)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/, 'Format d’image encodée invalide.'),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    consent: z.literal(true),
  })
  .strict();

export const creditConversationDraftSchema = z
  .object({
    activity: z.enum(['culture', 'elevage', 'mixte']).optional(),
    purpose: z.string().trim().max(2000).optional(),
    amount: z.number().finite().positive().max(1_000_000_000).optional(),
    months: z.number().int().positive().max(120).optional(),
    monthlyIncome: z.number().finite().nonnegative().max(1_000_000_000).optional(),
    monthlyExpenses: z.number().finite().nonnegative().max(1_000_000_000).optional(),
  })
  .strict();

export type CreditConversationDraft = z.infer<typeof creditConversationDraftSchema>;

export const conversationalCreditInputSchema = z
  .object({
    message: z.string().trim().min(1).max(2000),
    language: safeLanguageSchema,
    currentDraft: creditConversationDraftSchema,
    history: z.array(chatMessageSchema).max(20).optional(),
  })
  .strict();

export const creditAnalysisInputSchema = z
  .object({
    ...creditDraftSchema.shape,
    language: safeLanguageSchema,
  })
  .strict();

export type GeminiActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type AgriAssistantResponse = {
  answer: string;
};

export type SelfiePreviewResponse = {
  suitable: boolean;
  lighting: 'bonne' | 'moyenne' | 'insuffisante';
  feedback: string;
  summary: string;
};

export type CreditFieldKey =
  | 'activity'
  | 'purpose'
  | 'amount'
  | 'months'
  | 'monthlyIncome'
  | 'monthlyExpenses';

export type ConversationalCreditResponse = {
  reply: string;
  extractedDraft: CreditConversationDraft;
  missingFields: CreditFieldKey[];
  readyForEvaluation: boolean;
};

export type CreditAnalysisResponse = {
  readinessLevel: 'solide' | 'a_consolider' | 'prudent';
  summary: string;
  strengths: string[];
  risks: string[];
  recommendations: string[];
};
