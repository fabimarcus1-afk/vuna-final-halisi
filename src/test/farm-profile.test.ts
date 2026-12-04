import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_LABELS,
  computeLocalKycStatus,
  CREDIT_STATUS_LABELS,
  EMPTY_FARM_PROFILE_DETAILS,
  farmProfileDetailsSchema,
  getFarmProfileDetails,
  KYC_STATUS_LABELS,
  saveFarmProfileDetails,
} from '@/lib/farm-profile';

describe('Document-aligned farm profile and lifecycle statuses', () => {
  it('defines the three documented farm activity profiles', () => {
    expect(Object.keys(ACTIVITY_LABELS).sort()).toEqual(['culture', 'elevage', 'mixte']);
  });

  it('defines all official KYC and microcredit lifecycle statuses', () => {
    expect(Object.keys(KYC_STATUS_LABELS).sort()).toEqual([
      'a_corriger',
      'en_cours',
      'non_commencee',
      'validee',
    ]);
    expect(Object.keys(CREDIT_STATUS_LABELS).sort()).toEqual([
      'accepte',
      'brouillon',
      'en_etude',
      'refuse',
      'soumis',
    ]);
  });

  it('never reports validated KYC locally without a real Halisi response', () => {
    expect(computeLocalKycStatus({ hasProfile: false, selfiePrechecked: false })).toBe(
      'non_commencee',
    );
    expect(computeLocalKycStatus({ hasProfile: true, selfiePrechecked: true })).toBe(
      'en_cours',
    );
  });

  it('persists progressive farm details scoped per user', () => {
    const saved = saveFarmProfileDetails('user-1', {
      cropsPracticed: 'Haricots, manioc',
      approximateArea: '1,5 hectare',
      season: 'Saison A',
    });
    expect(saved.cropsPracticed).toBe('Haricots, manioc');
    expect(getFarmProfileDetails('user-1').approximateArea).toBe('1,5 hectare');
    expect(getFarmProfileDetails('user-2')).toEqual(EMPTY_FARM_PROFILE_DETAILS);
    expect(
      farmProfileDetailsSchema.safeParse({ ...EMPTY_FARM_PROFILE_DETAILS, unknownField: 'x' })
        .success,
    ).toBe(false);
  });
});
