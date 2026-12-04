import type { ActivityType, FarmProfileDetails } from '@/lib/farm-profile';

export function AdaptiveFarmFields({
  activity,
  details,
  onChange,
  defaultExpanded = false,
}: {
  activity: ActivityType;
  details: FarmProfileDetails;
  onChange: (next: FarmProfileDetails) => void;
  defaultExpanded?: boolean;
}) {
  const showCrops = activity === 'culture' || activity === 'mixte';
  const showLivestock = activity === 'elevage' || activity === 'mixte';

  function updateField<K extends keyof FarmProfileDetails>(key: K, value: FarmProfileDetails[K]) {
    onChange({ ...details, [key]: value });
  }

  return (
    <details
      open={defaultExpanded}
      className="rounded-xl border border-border bg-secondary/25 p-3.5 text-sm"
    >
      <summary className="cursor-pointer select-none font-semibold text-foreground">
        Compléter mon exploitation (progressif et facultatif)
      </summary>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        Vous pouvez remplir ces informations maintenant ou les modifier plus tard depuis votre profil.
      </p>

      <div className="mt-3 grid gap-3">
        {showCrops && (
          <div className="grid gap-3 rounded-lg border border-border/80 bg-card p-3">
            <p className="text-xs font-semibold text-primary">
              Volet Cultivateur (production végétale)
            </p>
            <label className="form-label">
              Cultures pratiquées
              <input
                className="form-control"
                maxLength={240}
                value={details.cropsPracticed}
                onChange={(e) => updateField('cropsPracticed', e.target.value)}
                placeholder="Ex. Haricots, manioc, maïs, bananier"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="form-label">
                Superficie approximative
                <input
                  className="form-control"
                  maxLength={80}
                  value={details.approximateArea}
                  onChange={(e) => updateField('approximateArea', e.target.value)}
                  placeholder="Ex. 1,5 hectare"
                />
              </label>
              <label className="form-label">
                Saison en cours
                <input
                  className="form-control"
                  maxLength={80}
                  value={details.season}
                  onChange={(e) => updateField('season', e.target.value)}
                  placeholder="Ex. Saison A / Saison B"
                />
              </label>
            </div>
            <label className="form-label">
              Calendrier des travaux
              <input
                className="form-control"
                maxLength={300}
                value={details.workCalendar}
                onChange={(e) => updateField('workCalendar', e.target.value)}
                placeholder="Ex. Semis septembre, sarclage octobre, récolte décembre"
              />
            </label>
          </div>
        )}

        {showLivestock && (
          <div className="grid gap-3 rounded-lg border border-border/80 bg-card p-3">
            <p className="text-xs font-semibold text-primary">
              Volet Éleveur (cheptel et santé)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="form-label">
                Types d’animaux
                <input
                  className="form-control"
                  maxLength={240}
                  value={details.animalTypes}
                  onChange={(e) => updateField('animalTypes', e.target.value)}
                  placeholder="Ex. Chèvres, poules, vaches"
                />
              </label>
              <label className="form-label">
                Taille approximative du cheptel
                <input
                  className="form-control"
                  maxLength={80}
                  value={details.herdSize}
                  onChange={(e) => updateField('herdSize', e.target.value)}
                  placeholder="Ex. 12 chèvres, 30 poules"
                />
              </label>
            </div>
            <label className="form-label">
              Alimentation et suivi sanitaire
              <input
                className="form-control"
                maxLength={300}
                value={details.feedingAndHealth}
                onChange={(e) => updateField('feedingAndHealth', e.target.value)}
                placeholder="Ex. Pâturage local, vaccination trimestrielle"
              />
            </label>
            <label className="form-label">
              Objectifs de production
              <input
                className="form-control"
                maxLength={240}
                value={details.productionGoals}
                onChange={(e) => updateField('productionGoals', e.target.value)}
                placeholder="Ex. Lait, œufs, reproduction"
              />
            </label>
          </div>
        )}

        <div className="grid gap-3 rounded-lg border border-border/80 bg-card p-3">
          <p className="text-xs font-semibold text-foreground">
            Objectifs, difficultés et besoins déclarés
          </p>
          <label className="form-label">
            Objectif principal de la saison
            <input
              className="form-control"
              maxLength={300}
              value={details.objectives}
              onChange={(e) => updateField('objectives', e.target.value)}
              placeholder="Ex. Augmenter la récolte de haricots ou agrandir l’enclos"
            />
          </label>
          <label className="form-label">
            Difficultés rencontrées
            <input
              className="form-control"
              maxLength={300}
              value={details.difficulties}
              onChange={(e) => updateField('difficulties', e.target.value)}
              placeholder="Ex. Manque d’intrants, accès à l’eau, maladies animales"
            />
          </label>
          <label className="form-label">
            Besoins prioritaires
            <input
              className="form-control"
              maxLength={300}
              value={details.needs}
              onChange={(e) => updateField('needs', e.target.value)}
              placeholder="Ex. Semences améliorées, suivi vétérinaire, microcrédit"
            />
          </label>
        </div>
      </div>
    </details>
  );
}
