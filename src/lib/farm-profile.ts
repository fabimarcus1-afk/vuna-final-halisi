import { z } from 'zod';

export type ActivityType = 'culture' | 'elevage' | 'mixte';

export type KycStatus = 'non_commencee' | 'en_cours' | 'validee' | 'a_corriger';

export type CreditStatus = 'brouillon' | 'soumis' | 'en_etude' | 'accepte' | 'refuse';

export const KYC_STATUS_LABELS: Record<KycStatus, { label: string; description: string }> = {
  non_commencee: {
    label: 'Non commencée',
    description: 'Aucune vérification envoyée au service Halisi pour le moment.',
  },
  en_cours: {
    label: 'En cours (préparation locale)',
    description: 'Dossier préparé localement — la validation officielle attend l’API Halisi.',
  },
  validee: {
    label: 'Validée',
    description: 'Identité confirmée par le service officiel Halisi.',
  },
  a_corriger: {
    label: 'À corriger',
    description: 'Des précisions sont demandées par le service partenaire.',
  },
};

export const CREDIT_STATUS_LABELS: Record<CreditStatus, string> = {
  brouillon: 'Brouillon',
  soumis: 'Soumis',
  en_etude: 'En étude',
  accepte: 'Accepté',
  refuse: 'Refusé',
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  culture: 'Cultivateur / cultivatrice',
  elevage: 'Éleveur / éleveuse',
  mixte: 'Activité mixte (culture & élevage)',
};

export const farmProfileDetailsSchema = z
  .object({
    cropsPracticed: z.string().trim().max(240).default(''),
    approximateArea: z.string().trim().max(80).default(''),
    season: z.string().trim().max(80).default(''),
    workCalendar: z.string().trim().max(300).default(''),
    animalTypes: z.string().trim().max(240).default(''),
    herdSize: z.string().trim().max(80).default(''),
    feedingAndHealth: z.string().trim().max(300).default(''),
    productionGoals: z.string().trim().max(240).default(''),
    objectives: z.string().trim().max(300).default(''),
    difficulties: z.string().trim().max(300).default(''),
    needs: z.string().trim().max(300).default(''),
    selfiePrechecked: z.boolean().default(false),
    updatedAt: z.string().trim().max(64).default(''),
  })
  .strict();

export type FarmProfileDetails = z.infer<typeof farmProfileDetailsSchema>;

export const EMPTY_FARM_PROFILE_DETAILS: FarmProfileDetails = {
  cropsPracticed: '',
  approximateArea: '',
  season: '',
  workCalendar: '',
  animalTypes: '',
  herdSize: '',
  feedingAndHealth: '',
  productionGoals: '',
  objectives: '',
  difficulties: '',
  needs: '',
  selfiePrechecked: false,
  updatedAt: '',
};

const DETAILS_PREFIX = 'vuna_farm_details:';

export function getFarmProfileDetails(userId: string): FarmProfileDetails {
  if (typeof window === 'undefined' || !userId) return EMPTY_FARM_PROFILE_DETAILS;
  try {
    const raw = window.localStorage.getItem(`${DETAILS_PREFIX}${userId}`);
    if (!raw) return EMPTY_FARM_PROFILE_DETAILS;
    const parsed = farmProfileDetailsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY_FARM_PROFILE_DETAILS;
  } catch {
    return EMPTY_FARM_PROFILE_DETAILS;
  }
}

export function saveFarmProfileDetails(
  userId: string,
  details: Partial<FarmProfileDetails>,
): FarmProfileDetails {
  const current = getFarmProfileDetails(userId);
  const merged = farmProfileDetailsSchema.parse({
    ...current,
    ...details,
    updatedAt: new Date().toISOString(),
  });
  if (typeof window !== 'undefined' && userId) {
    try {
      window.localStorage.setItem(`${DETAILS_PREFIX}${userId}`, JSON.stringify(merged));
    } catch {
      // ignore storage quota errors
    }
  }
  return merged;
}

export function computeLocalKycStatus(options: {
  hasProfile: boolean;
  selfiePrechecked?: boolean;
}): KycStatus {
  // Never claim 'validee' without a real Halisi partner verification response.
  if (options.hasProfile || options.selfiePrechecked) {
    return 'en_cours';
  }
  return 'non_commencee';
}
