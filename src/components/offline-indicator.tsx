import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-950"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <WifiOff size={15} className="shrink-0 text-amber-700" />
        <span>
          Mode hors connexion actif : vos activités et questions restent enregistrées localement
          pour synchronisation automatique.
        </span>
      </div>
    </div>
  );
}
