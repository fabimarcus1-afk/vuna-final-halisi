import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Sprout,
  Bird,
  Trash2,
  WifiOff,
  RefreshCw,
  Wallet,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAccount } from './vuna-shell';
import type { Database } from '@/integrations/supabase/types';
import {
  addPendingRecord,
  getCachedRecords,
  getPendingRecords,
  removePendingRecord,
  setCachedRecords,
  type PendingFarmRecord,
} from '@/lib/offline-queue';
import {
  decodeFarmRecord,
  encodeFarmNotes,
  FARM_CATEGORY_LABELS,
  toDbFarmKind,
  type FarmCategory,
} from '@/lib/farm-records-codec';
import { toast } from 'sonner';
import { z } from 'zod';

type Row = Database['public']['Tables']['farm_records']['Row'];

const TRACKED_CATEGORIES = [
  'culture',
  'elevage',
  'stock',
  'depense',
  'recolte',
  'vente',
  'evenement_animal',
  'rappel',
] as const;

const farmRecordInputSchema = z.object({
  category: z.enum(TRACKED_CATEGORIES),
  name: z.string().trim().min(1, 'Indiquez un titre ou nom d’activité.').max(120),
  quantity: z.number().finite().nonnegative().max(1_000_000_000),
  unit: z.enum(['kg', 'hectares', 'animaux', 'sacs', 'USD', 'FC', 'tâche']),
  notes: z.string().trim().max(950),
  due_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format de date invalide.')
    .nullable(),
});

function CategoryIcon({ category }: { category: FarmCategory }) {
  if (category === 'elevage' || category === 'evenement_animal') return <Bird />;
  if (category === 'depense' || category === 'vente') return <Wallet />;
  if (category === 'rappel') return <CalendarClock />;
  if (category === 'recolte' || category === 'stock') return <ClipboardList />;
  return <Sprout />;
}

export function FarmRecords({
  onSummaryChange,
}: {
  onSummaryChange?: (rows: Row[], pending: PendingFarmRecord[]) => void;
}) {
  const { user, signIn } = useAccount();
  const [rows, setRows] = useState<Row[]>([]);
  const [pending, setPending] = useState<PendingFarmRecord[]>([]);
  const [filterGroup, setFilterGroup] = useState<'all' | 'activites' | 'finances' | 'rappels'>('all');
  const [open, setOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<FarmCategory>('culture');
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    onSummaryChange?.(rows, pending);
  }, [rows, pending, onSummaryChange]);

  const load = useCallback(async () => {
    if (!user) return;
    setPending(getPendingRecords(user.id));

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setRows(getCachedRecords<Row>(user.id));
      return;
    }

    const { data, error } = await supabase
      .from('farm_records')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      setRows(getCachedRecords<Row>(user.id));
      toast.error('Mode hors connexion : affichage des données enregistrées localement.');
    } else {
      const list = data ?? [];
      setRows(list);
      setCachedRecords(user.id, list);
    }
  }, [user]);

  const syncPending = useCallback(async () => {
    if (!user) return;
    const queued = getPendingRecords(user.id);
    if (queued.length === 0) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    setSyncing(true);
    let syncedCount = 0;
    for (const item of queued) {
      const { error } = await supabase.from('farm_records').insert({
        user_id: user.id,
        kind: toDbFarmKind(item.kind),
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        notes: item.notes,
        due_date: item.due_date,
      });
      if (!error) {
        removePendingRecord(user.id, item.localId);
        syncedCount += 1;
      }
    }
    setSyncing(false);
    setPending(getPendingRecords(user.id));
    if (syncedCount > 0) {
      toast.success(`${syncedCount} enregistrement(s) synchronisé(s).`);
      await load();
    }
  }, [user, load]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setOnline(navigator.onLine);
    const onOnline = () => {
      setOnline(true);
      void syncPending();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncPending]);

  useEffect(() => {
    if (user) {
      void load().then(() => syncPending());
    } else {
      setRows([]);
      setPending([]);
    }
  }, [user, load, syncPending]);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    const f = new FormData(e.currentTarget);
    const rawDueDate = String(f.get('due_date') ?? '').trim();
    const parsed = farmRecordInputSchema.safeParse({
      category: String(f.get('category') ?? ''),
      name: String(f.get('name') ?? ''),
      quantity: Number(f.get('quantity') ?? 0),
      unit: String(f.get('unit') ?? ''),
      notes: String(f.get('notes') ?? ''),
      due_date: rawDueDate ? rawDueDate : null,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Vérifiez les informations saisies.');
      return;
    }

    setBusy(true);
    const dbEntry = {
      kind: toDbFarmKind(parsed.data.category),
      name: parsed.data.name,
      quantity: parsed.data.quantity,
      unit: parsed.data.unit,
      notes: encodeFarmNotes(parsed.data.category, parsed.data.notes),
      due_date: parsed.data.due_date,
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      addPendingRecord(user.id, dbEntry);
      setPending(getPendingRecords(user.id));
      setBusy(false);
      setOpen(false);
      toast.success('Enregistré hors connexion. Synchronisation automatique dès le retour d’Internet.');
      return;
    }

    const { error } = await supabase.from('farm_records').insert({
      user_id: user.id,
      ...dbEntry,
    });
    setBusy(false);

    if (error) {
      addPendingRecord(user.id, dbEntry);
      setPending(getPendingRecords(user.id));
      setOpen(false);
      toast.success('Enregistré localement en attente de synchronisation.');
    } else {
      setOpen(false);
      toast.success('Activité enregistrée');
      await load();
    }
  }

  async function toggleReminderDone(row: Row) {
    if (!user) return;
    const { error } = await supabase
      .from('farm_records')
      .update({ completed: !row.completed })
      .eq('id', row.id)
      .eq('user_id', user.id);
    if (error) {
      toast.error('Mise à jour impossible pour le moment.');
    } else {
      await load();
    }
  }

  async function remove(id: string) {
    if (!user) return;
    const { error } = await supabase
      .from('farm_records')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) toast.error('Suppression impossible pour le moment.');
    else await load();
  }

  function matchesFilter(category: FarmCategory): boolean {
    if (filterGroup === 'all') return true;
    if (filterGroup === 'activites') {
      return (
        category === 'culture' ||
        category === 'elevage' ||
        category === 'recolte' ||
        category === 'stock' ||
        category === 'evenement_animal'
      );
    }
    if (filterGroup === 'finances') {
      return category === 'depense' || category === 'vente';
    }
    return category === 'rappel';
  }

  const shown = rows
    .map((r) => ({ row: r, decoded: decodeFarmRecord(r.kind, r.notes) }))
    .filter((entry) => matchesFilter(entry.decoded.category));

  const shownPending = pending
    .map((r) => ({ row: r, decoded: decodeFarmRecord(r.kind, r.notes) }))
    .filter((entry) => matchesFilter(entry.decoded.category));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="section-title">Journal d’exploitation & suivi</h2>
          {!online && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-primary">
              <WifiOff size={13} />
              Hors connexion
            </span>
          )}
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          {user && pending.length > 0 && online && (
            <Button
              variant="outline"
              disabled={syncing}
              className="min-h-[44px] flex-1 rounded-xl sm:flex-initial"
              onClick={() => void syncPending()}
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              Synchroniser ({pending.length})
            </Button>
          )}
          <Button
            className="min-h-[44px] flex-1 rounded-xl sm:flex-initial"
            onClick={() => (user ? setOpen(true) : signIn())}
          >
            <Plus />
            Ajouter un suivi
          </Button>
        </div>
      </div>

      {user && (
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: 'all' as const, label: 'Tout' },
            { id: 'activites' as const, label: 'Cultures, récoltes & animaux' },
            { id: 'finances' as const, label: 'Dépenses & ventes' },
            { id: 'rappels' as const, label: 'Rappels' },
          ].map((tab) => (
            <Button
              key={tab.id}
              type="button"
              variant={filterGroup === tab.id ? 'default' : 'outline'}
              className="min-h-[44px] rounded-xl text-xs"
              onClick={() => setFilterGroup(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      )}

      {!user ? (
        <div className="surface mt-5 px-5 py-10 text-center">
          <Sprout className="mx-auto mb-3 text-primary" size={34} />
          <h3 className="font-semibold">Votre exploitation commence ici</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Connectez-vous ou créez votre compte sur « Identité & KYC » pour enregistrer vos cultures, votre cheptel, vos dépenses, récoltes, ventes et rappels.
          </p>
          <Button onClick={signIn} className="mt-5 min-h-[44px] w-full rounded-xl sm:w-auto">
            Se connecter ou créer mon compte
          </Button>
        </div>
      ) : shown.length === 0 && shownPending.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          Aucun enregistrement dans cette catégorie pour le moment.
        </p>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {shownPending.map(({ row: r, decoded }) => (
            <div className="surface flex items-start gap-3.5 border-dashed p-4 sm:p-5" key={r.localId}>
              <div className="icon-tile">
                <CategoryIcon category={decoded.category} />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                  {FARM_CATEGORY_LABELS[decoded.category]}
                </span>
                <h3 className="mt-0.5 font-semibold">{r.name}</h3>
                <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                  {r.quantity} {r.unit}
                  {r.due_date ? ` · Échéance : ${r.due_date}` : ''}
                </p>
                {decoded.notes && (
                  <p className="mt-2 break-words text-xs text-muted-foreground">{decoded.notes}</p>
                )}
                <span className="mt-1 inline-block text-xs font-medium text-amber-700">
                  En attente de synchronisation (hors connexion)
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl"
                aria-label={`Supprimer ${r.name}`}
                onClick={() => {
                  removePendingRecord(user.id, r.localId);
                  setPending(getPendingRecords(user.id));
                }}
              >
                <Trash2 />
              </Button>
            </div>
          ))}

          {shown.map(({ row: r, decoded }) => (
            <div className="surface flex items-start gap-3.5 p-4 sm:p-5" key={r.id}>
              <div className="icon-tile">
                <CategoryIcon category={decoded.category} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                    {FARM_CATEGORY_LABELS[decoded.category]}
                  </span>
                  {decoded.category === 'rappel' && r.completed && (
                    <span className="text-[11px] font-medium text-muted-foreground">· Terminé</span>
                  )}
                </div>
                <h3 className={`mt-0.5 font-semibold ${r.completed ? 'line-through opacity-70' : ''}`}>
                  {r.name}
                </h3>
                <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                  {r.quantity} {r.unit}
                  {r.due_date ? ` · Date : ${r.due_date}` : ''}
                </p>
                {decoded.notes && (
                  <p className="mt-2 break-words text-xs text-muted-foreground">{decoded.notes}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {decoded.category === 'rappel' && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="min-h-[44px] min-w-[44px] rounded-xl text-primary"
                    aria-label={r.completed ? `Rouvrir ${r.name}` : `Marquer ${r.name} terminé`}
                    onClick={() => void toggleReminderDone(r)}
                  >
                    <CheckCircle2 />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-[44px] min-w-[44px] rounded-xl"
                  aria-label={`Supprimer ${r.name}`}
                  onClick={() => void remove(r.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Enregistrer un suivi d’exploitation</DialogTitle>
          <DialogDescription>
            Ajoutez une activité, dépense, récolte, vente, événement animal ou rappel. Sauvegarde locale automatique si le réseau est absent.
          </DialogDescription>
          <form onSubmit={save} className="grid gap-4">
            <label className="form-label">
              Catégorie
              <select
                name="category"
                className="form-control"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as FarmCategory)}
              >
                <option value="culture">Culture (semis, parcelle, entretien)</option>
                <option value="elevage">Élevage (cheptel)</option>
                <option value="depense">Dépense (semences, aliment, soins)</option>
                <option value="recolte">Récolte</option>
                <option value="vente">Vente</option>
                <option value="evenement_animal">Événement animal (vaccination, naissance, soin)</option>
                <option value="rappel">Rappel / tâche planifiée</option>
              </select>
            </label>
            <label className="form-label">
              Intitulé / Observation
              <input
                required
                name="name"
                maxLength={120}
                className="form-control"
                placeholder="Ex. Semis haricots / Achat aliment poules / Vaccin chèvres"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="form-label">
                Quantité ou montant
                <input
                  required
                  min="0"
                  step="any"
                  type="number"
                  name="quantity"
                  defaultValue={selectedCategory === 'rappel' ? 1 : undefined}
                  className="form-control"
                />
              </label>
              <label className="form-label">
                Unité
                <select
                  name="unit"
                  className="form-control"
                  defaultValue={
                    selectedCategory === 'depense' || selectedCategory === 'vente'
                      ? 'USD'
                      : selectedCategory === 'rappel'
                        ? 'tâche'
                        : 'kg'
                  }
                >
                  <option value="kg">kg</option>
                  <option value="hectares">hectares</option>
                  <option value="animaux">animaux</option>
                  <option value="sacs">sacs</option>
                  <option value="USD">USD</option>
                  <option value="FC">FC</option>
                  <option value="tâche">tâche</option>
                </select>
              </label>
            </div>
            <label className="form-label">
              Date d’échéance ou de suivi (optionnel)
              <input type="date" name="due_date" className="form-control" />
            </label>
            <label className="form-label">
              Notes complémentaires
              <textarea
                name="notes"
                maxLength={950}
                className="form-control"
                placeholder="Ex. Observations sur la parcelle, dépenses ou soins effectués…"
              />
            </label>
            <Button disabled={busy} type="submit" className="min-h-[44px] rounded-xl">
              {busy ? 'Enregistrement…' : 'Enregistrer'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}