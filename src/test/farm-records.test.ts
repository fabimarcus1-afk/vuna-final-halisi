import { describe, expect, it } from 'vitest';
import {
  decodeFarmRecord,
  encodeFarmNotes,
  FARM_CATEGORY_LABELS,
  toDbFarmKind,
  type FarmCategory,
} from '@/lib/farm-records-codec';

describe('Farm records DB compatibility codec', () => {
  it('maps every UI tracking category to a valid Postgres CHECK kind', () => {
    const allowedDbKinds = new Set(['culture', 'elevage', 'stock', 'rappel']);
    const categories = Object.keys(FARM_CATEGORY_LABELS) as FarmCategory[];

    for (const category of categories) {
      expect(allowedDbKinds.has(toDbFarmKind(category))).toBe(true);
    }

    expect(toDbFarmKind('culture')).toBe('culture');
    expect(toDbFarmKind('elevage')).toBe('elevage');
    expect(toDbFarmKind('evenement_animal')).toBe('elevage');
    expect(toDbFarmKind('rappel')).toBe('rappel');
    expect(toDbFarmKind('stock')).toBe('stock');
    expect(toDbFarmKind('depense')).toBe('stock');
    expect(toDbFarmKind('recolte')).toBe('stock');
    expect(toDbFarmKind('vente')).toBe('stock');
  });

  it('round-trips extended categories through encoded notes cleanly', () => {
    const extended: FarmCategory[] = ['depense', 'recolte', 'vente', 'evenement_animal'];

    for (const category of extended) {
      const encoded = encodeFarmNotes(category, 'Sac de semences à Kabare');
      const dbKind = toDbFarmKind(category);
      expect(decodeFarmRecord(dbKind, encoded)).toEqual({
        category,
        notes: 'Sac de semences à Kabare',
      });
    }

    expect(decodeFarmRecord(toDbFarmKind('depense'), encodeFarmNotes('depense', ''))).toEqual({
      category: 'depense',
      notes: '',
    });
  });

  it('preserves native DB categories without prefixes and falls back safely', () => {
    expect(encodeFarmNotes('culture', 'Manioc saison A')).toBe('Manioc saison A');
    expect(decodeFarmRecord('culture', 'Manioc saison A')).toEqual({
      category: 'culture',
      notes: 'Manioc saison A',
    });
    expect(decodeFarmRecord('unknown', 'Note libre')).toEqual({
      category: 'culture',
      notes: 'Note libre',
    });
  });
});
