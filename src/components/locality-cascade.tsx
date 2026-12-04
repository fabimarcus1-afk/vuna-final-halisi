import { useEffect, useRef, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  detectCountryByPhone,
  formatLocalityString,
  parseLocalityString,
} from '@/lib/locations';

const OTHER_VALUE = '__other__';

export function LocalityCascade({
  phone,
  initialVillage = '',
  onLocalityChange,
}: {
  phone: string;
  initialVillage?: string;
  onLocalityChange: (formattedLocality: string) => void;
}) {
  const detectedCountry = detectCountryByPhone(phone);
  const detectedCode = detectedCountry?.code ?? '';

  const initialParsed = useRef(
    parseLocalityString(initialVillage, detectedCode || undefined),
  ).current;
  const hasInteractedRef = useRef(false);
  const prevDetectedCodeRef = useRef<string>(detectedCode);

  const [manualOverride, setManualOverride] = useState<boolean>(
    Boolean(detectedCode && initialVillage && !initialParsed.provinceId && !initialParsed.village),
  );
  const [provinceId, setProvinceId] = useState<string>(initialParsed.provinceId);
  const [customProvince, setCustomProvince] = useState<string>('');
  const [groupementId, setGroupementId] = useState<string>(initialParsed.groupementId);
  const [customGroupement, setCustomGroupement] = useState<string>('');
  const [villageSelect, setVillageSelect] = useState<string>(initialParsed.village);
  const [customVillage, setCustomVillage] = useState<string>(
    initialParsed.village ? '' : initialVillage,
  );
  const [manualRegion, setManualRegion] = useState<string>('');
  const [manualPlace, setManualPlace] = useState<string>(
    detectedCode && (initialParsed.provinceId || initialParsed.village) ? '' : initialVillage,
  );

  // React strictly to whether the entered phone number matches an available country dial code.
  useEffect(() => {
    if (detectedCode !== prevDetectedCodeRef.current) {
      prevDetectedCodeRef.current = detectedCode;
      hasInteractedRef.current = true;
      setManualOverride(false);
      setProvinceId('');
      setCustomProvince('');
      setGroupementId('');
      setCustomGroupement('');
      setVillageSelect('');
      setCustomVillage('');
    }
  }, [detectedCode]);

  const showAutomaticCascade = Boolean(detectedCountry && !manualOverride);
  const country = showAutomaticCascade ? detectedCountry : undefined;
  const provinces = country?.provinces ?? [];
  const province = provinces.find((p) => p.id === provinceId);
  const groupements = province?.groupements ?? [];
  const groupement = groupements.find((g) => g.id === groupementId);
  const villages = groupement?.villages ?? [];

  const chosenProvince =
    provinceId === OTHER_VALUE ? customProvince : (province?.name ?? '');
  const chosenGroupement =
    provinceId === OTHER_VALUE || groupementId === OTHER_VALUE
      ? customGroupement
      : (groupement?.name ?? '');
  const chosenVillage =
    provinceId === OTHER_VALUE ||
    groupementId === OTHER_VALUE ||
    villageSelect === OTHER_VALUE
      ? customVillage
      : villageSelect;

  const formatted = country
    ? formatLocalityString({
        village: chosenVillage,
        groupement: chosenGroupement,
        province: chosenProvince,
        countryName: country.name,
      })
    : [manualPlace.trim(), manualRegion.trim()].filter(Boolean).join(' · ').slice(0, 120);

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    onLocalityChange(formatted);
  }, [formatted, onLocalityChange]);

  function handleProvinceSelect(nextProvinceId: string) {
    hasInteractedRef.current = true;
    setProvinceId(nextProvinceId);
    setCustomProvince('');
    setGroupementId('');
    setCustomGroupement('');
    setVillageSelect('');
    setCustomVillage('');
  }

  function handleGroupementSelect(nextGroupementId: string) {
    hasInteractedRef.current = true;
    setGroupementId(nextGroupementId);
    setCustomGroupement('');
    setVillageSelect('');
    setCustomVillage('');
  }

  return (
    <div className="grid gap-3 rounded-lg border border-border bg-secondary/30 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {showAutomaticCascade && country
            ? `Indicatif ${country.dialCode} reconnu (${country.name}) : sélection guidée activée.`
            : 'Saisie manuelle libre : entrez votre pays, région et village sans restriction.'}
        </span>
        {showAutomaticCascade ? (
          <button
            type="button"
            className="font-medium text-primary underline underline-offset-2"
            onClick={() => {
              hasInteractedRef.current = true;
              setManualOverride(true);
            }}
          >
            Saisir manuellement
          </button>
        ) : detectedCountry ? (
          <button
            type="button"
            className="font-medium text-primary underline underline-offset-2"
            onClick={() => {
              hasInteractedRef.current = true;
              setManualOverride(false);
            }}
          >
            Utiliser le choix automatique ({detectedCountry.name})
          </button>
        ) : null}
      </div>

      {!showAutomaticCascade || !country ? (
        <div className="grid gap-3">
          <label className="form-label">
            Pays / Province ou Région (optionnel)
            <input
              className="form-control"
              maxLength={60}
              value={manualRegion}
              onChange={(e) => {
                hasInteractedRef.current = true;
                setManualRegion(e.target.value);
              }}
              placeholder="Ex. RD Congo, Sénégal, France…"
            />
          </label>
          <label className="form-label">
            Village, quartier ou ville
            <input
              className="form-control"
              autoComplete="address-level2"
              maxLength={80}
              value={manualPlace}
              onChange={(e) => {
                hasInteractedRef.current = true;
                setManualPlace(e.target.value);
              }}
              placeholder="Saisissez librement votre village ou localité"
            />
          </label>
        </div>
      ) : (
        <>
          <div className="rounded-md border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
            <span className="text-muted-foreground">Pays détecté par votre numéro : </span>
            <strong className="text-foreground">
              {country.name} ({country.dialCode})
            </strong>
          </div>

          <div className="form-label">
            <span id="province-label">Province / Région</span>
            <Select value={provinceId} onValueChange={handleProvinceSelect}>
              <SelectTrigger aria-labelledby="province-label">
                <SelectValue placeholder={`Choisissez une province (${country.name})…`} />
              </SelectTrigger>
              <SelectContent>
                {provinces.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
                <SelectItem value={OTHER_VALUE}>Autre province (saisir)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {provinceId === OTHER_VALUE && (
            <label className="form-label">
              Nom de la province / région
              <input
                className="form-control"
                maxLength={50}
                value={customProvince}
                onChange={(e) => {
                  hasInteractedRef.current = true;
                  setCustomProvince(e.target.value);
                }}
                placeholder="Ex. Province ou région"
              />
            </label>
          )}

          {provinceId !== OTHER_VALUE && (
            <div className="form-label">
              <span id="groupement-label">Territoire / Groupement</span>
              <Select
                value={groupementId}
                onValueChange={handleGroupementSelect}
                disabled={!province}
              >
                <SelectTrigger aria-labelledby="groupement-label">
                  <SelectValue
                    placeholder={
                      province
                        ? `Choisissez un groupement (${province.name})…`
                        : 'Choisissez d’abord une province'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {groupements.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                    </SelectItem>
                  ))}
                  <SelectItem value={OTHER_VALUE}>Autre groupement (saisir)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {(provinceId === OTHER_VALUE || groupementId === OTHER_VALUE) && (
            <label className="form-label">
              Nom du groupement / secteur (optionnel)
              <input
                className="form-control"
                maxLength={60}
                value={customGroupement}
                onChange={(e) => {
                  hasInteractedRef.current = true;
                  setCustomGroupement(e.target.value);
                }}
                placeholder="Ex. Groupement local ou commune"
              />
            </label>
          )}

          {provinceId !== OTHER_VALUE && groupementId !== OTHER_VALUE && (
            <div className="form-label">
              <span id="village-label">Village / Localité</span>
              <Select
                value={villageSelect}
                onValueChange={(val) => {
                  hasInteractedRef.current = true;
                  setVillageSelect(val);
                  if (val !== OTHER_VALUE) setCustomVillage('');
                }}
                disabled={!groupementId}
              >
                <SelectTrigger aria-labelledby="village-label">
                  <SelectValue
                    placeholder={
                      groupementId
                        ? 'Choisissez votre village…'
                        : 'Choisissez d’abord un groupement'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {villages.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                  <SelectItem value={OTHER_VALUE}>Autre village (saisir)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {(provinceId === OTHER_VALUE ||
            groupementId === OTHER_VALUE ||
            villageSelect === OTHER_VALUE) && (
            <label className="form-label">
              Nom du village
              <input
                className="form-control"
                autoComplete="address-level2"
                maxLength={80}
                value={customVillage}
                onChange={(e) => {
                  hasInteractedRef.current = true;
                  setCustomVillage(e.target.value);
                }}
                placeholder="Saisissez le nom de votre village"
              />
            </label>
          )}
        </>
      )}

      {(formatted || initialVillage) && (
        <p className="text-xs text-muted-foreground">
          Localité enregistrée :{' '}
          <span className="font-medium text-foreground">
            {hasInteractedRef.current ? formatted : initialVillage || formatted}
          </span>
        </p>
      )}
    </div>
  );
}
