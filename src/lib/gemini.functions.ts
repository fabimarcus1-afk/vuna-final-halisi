import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import {
  agriAssistantInputSchema,
  conversationalCreditInputSchema,
  creditAnalysisInputSchema,
  selfiePreviewInputSchema,
} from './gemini.contracts';

function resolveClientKey(): string {
  try {
    const req = getRequest();
    const cfIp = req?.headers.get('cf-connecting-ip');
    const forwarded = req?.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    return cfIp || forwarded || 'unknown-client';
  } catch {
    return 'unknown-client';
  }
}

export const askAgriAssistant = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => agriAssistantInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { runAgriAssistant } = await import('./gemini.server');
    return runAgriAssistant(data, resolveClientKey());
  });

export const checkSelfieWithGemini = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => selfiePreviewInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { runSelfiePreview } = await import('./gemini.server');
    return runSelfiePreview(data, resolveClientKey());
  });

export const converseCreditWithGemini = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => conversationalCreditInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { runConversationalCredit } = await import('./gemini.server');
    return runConversationalCredit(data, resolveClientKey());
  });

export const analyzeCreditWithGemini = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => creditAnalysisInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { runCreditAnalysis } = await import('./gemini.server');
    return runCreditAnalysis(data, resolveClientKey());
  });
