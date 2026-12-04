import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, ShieldCheck } from "lucide-react";
import { getHalisiStatus } from "@/lib/halisi.functions";
import type { HalisiPreparationResult } from "@/lib/halisi.contracts";

const operations = [
  {
    step: "1. Enrôlement KYC & Selfie",
    detail: "Pré-contrôle photo + identité locale prêts pour la passerelle Halisi.",
  },
  {
    step: "2. Vérification faciale",
    detail: "Contrat serveur sécurisé prêt à recevoir l’endpoint Halisi.",
  },
  {
    step: "3. Microcrédit responsable",
    detail: "Collecte conversationnelle & récapitulatif prêts pour soumission.",
  },
] as const;

export function HalisiReadinessCard({ compact = false }: { compact?: boolean }) {
  const [serverStatus, setServerStatus] = useState<HalisiPreparationResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getHalisiStatus()
      .then((res) => {
        if (!cancelled) setServerStatus(res);
      })
      .catch(() => {
        // fallback cleanly to default status
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const badgeLabel =
    serverStatus?.code === "HALISI_CONTRACT_PENDING"
      ? "Clés détectées · Contrat en attente"
      : "En attente des clés API";

  return (
    <aside className="rounded-2xl border border-border bg-secondary/45 p-4 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <ShieldCheck size={16} className="shrink-0 text-primary" />
          <span>Passerelle API Halisi prête côté serveur</span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-muted-foreground">
          <Clock3 size={13} />
          {badgeLabel}
        </span>
      </div>
      {serverStatus?.code === "HALISI_CONTRACT_PENDING" && (
        <p className="mt-2 text-[11px] leading-relaxed text-primary">
          {serverStatus.message}
        </p>
      )}
      {!compact && (
        <ul className="mt-3 space-y-2 text-muted-foreground">
          {operations.map((item) => (
            <li key={item.step} className="flex items-start gap-2">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-primary" />
              <span>
                <strong className="text-foreground">{item.step}</strong> · {item.detail}
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
