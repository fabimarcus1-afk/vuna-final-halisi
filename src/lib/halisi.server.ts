import type { HalisiPreparationResult } from './halisi.contracts';

type HalisiServerConfig = { baseUrl?: string | undefined; apiKey?: string | undefined; clientId?: string | undefined; clientSecret?: string | undefined };

function isSafeHalisiOrigin(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host === '0.0.0.0' ||
      host === '[::1]' ||
      host === '::1' ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^(?:fc|fd|fe80)/i.test(host.replace(/^\[|\]$/g, ''))
    ) {
      return false;
    }
    return Boolean(host);
  } catch {
    return false;
  }
}

// The handler supplies env values. Never serialize, log, or return this object.
export function prepareHalisiBoundary(config: HalisiServerConfig): HalisiPreparationResult {
  const credentialAvailable = Boolean(config.apiKey || (config.clientId && config.clientSecret));
  if (!config.baseUrl || !credentialAvailable || !isSafeHalisiOrigin(config.baseUrl)) {
    return {
      status: 'not_connected',
      code: 'HALISI_NOT_CONFIGURED',
      message: 'Halisi n’est pas encore connecté. La documentation et les accès de test sont nécessaires.',
    };
  }
  // Credentials alone must NEVER enable undocumented requests.
  return {
    status: 'not_connected',
    code: 'HALISI_CONTRACT_PENDING',
    message: 'L’intégration attend la validation de la documentation Halisi. Aucune donnée n’a été envoyée.',
  };
}