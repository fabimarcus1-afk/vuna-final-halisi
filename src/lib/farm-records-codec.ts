export type DbFarmKind = 'culture' | 'elevage' | 'stock' | 'rappel';

export type FarmCategory =
  | 'culture'
  | 'elevage'
  | 'stock'
  | 'depense'
  | 'recolte'
  | 'vente'
  | 'evenement_animal'
  | 'rappel';

export const FARM_CATEGORY_LABELS: Record<FarmCategory, string> = {
  culture: 'Culture',
  elevage: 'Élevage',
  stock: 'Stock',
  depense: 'Dépense',
  recolte: 'Récolte',
  vente: 'Vente',
  evenement_animal: 'Événement animal',
  rappel: 'Rappel / Tâche',
};

const TAG_REGEX = /^\[cat:(depense|recolte|vente|evenement_animal)\]\s*/;

export function toDbFarmKind(category: FarmCategory): DbFarmKind {
  if (category === 'culture') return 'culture';
  if (category === 'elevage' || category === 'evenement_animal') return 'elevage';
  if (category === 'rappel') return 'rappel';
  return 'stock';
}

export function encodeFarmNotes(category: FarmCategory, rawNotes: string): string {
  const cleaned = rawNotes.trim();
  if (
    category === 'depense' ||
    category === 'recolte' ||
    category === 'vente' ||
    category === 'evenement_animal'
  ) {
    return cleaned ? `[cat:${category}] ${cleaned}` : `[cat:${category}]`;
  }
  return cleaned;
}

export function decodeFarmRecord(
  dbKind: string,
  rawNotes: string,
): { category: FarmCategory; notes: string } {
  const match = rawNotes.match(TAG_REGEX);
  if (match && match[1]) {
    const category = match[1] as FarmCategory;
    const notes = rawNotes.slice(match[0].length).trim();
    return { category, notes };
  }
  if (
    dbKind === 'culture' ||
    dbKind === 'elevage' ||
    dbKind === 'stock' ||
    dbKind === 'rappel'
  ) {
    return { category: dbKind, notes: rawNotes };
  }
  return { category: 'culture', notes: rawNotes };
}
