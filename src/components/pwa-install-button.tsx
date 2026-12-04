import { useState } from "react";
import { Download, MoreVertical, PlusSquare, Share, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePWAInstall } from "@/hooks/usePWAInstall";

type Props = {
  tone?: "default" | "welcome";
  className?: string;
};

export function PWAInstallButton({ tone = "default", className = "" }: Props) {
  const { isInstalled, isIOS, canNativePrompt, promptInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) return null;

  async function handleClick() {
    if (canNativePrompt) {
      const outcome = await promptInstall();
      if (outcome !== "unavailable") return;
    }
    setGuideOpen(true);
  }

  return (
    <>
      <Button
        type="button"
        variant={tone === "welcome" ? "ghost" : "outline"}
        onClick={() => void handleClick()}
        aria-label="Installer l’application mobile VUNA Halisi"
        className={
          tone === "welcome"
            ? `min-h-[44px] rounded-xl border border-white/20 bg-black/30 px-3.5 text-xs font-semibold text-entry-foreground backdrop-blur-md hover:bg-black/45 hover:text-entry-foreground ${className}`
            : `min-h-[44px] rounded-xl px-3 text-xs font-semibold ${className}`
        }
      >
        <Download size={16} />
        <span>{tone === "welcome" ? "Installer l’app" : "App mobile"}</span>
      </Button>

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone size={18} className="text-primary" />
              Installer VUNA Halisi sur mobile
            </DialogTitle>
            <DialogDescription>
              Ajoutez VUNA Halisi sur votre écran d’accueil pour l’ouvrir en plein écran comme une
              application native, même avec un réseau limité.
            </DialogDescription>
          </DialogHeader>

          {isIOS ? (
            <ol className="space-y-3 text-sm leading-relaxed text-foreground">
              <li className="flex items-start gap-3 rounded-xl border border-border bg-secondary/40 p-3">
                <Share size={18} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  1. Appuyez sur le bouton <strong>Partager</strong> dans la barre Safari.
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-border bg-secondary/40 p-3">
                <PlusSquare size={18} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  2. Choisissez <strong>Sur l’écran d’accueil</strong> puis confirmez{" "}
                  <strong>Ajouter</strong>.
                </span>
              </li>
            </ol>
          ) : (
            <ol className="space-y-3 text-sm leading-relaxed text-foreground">
              <li className="flex items-start gap-3 rounded-xl border border-border bg-secondary/40 p-3">
                <MoreVertical size={18} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  1. Ouvrez le menu du navigateur (<strong>⋮</strong>) en haut à droite sur Android
                  / Chrome.
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-border bg-secondary/40 p-3">
                <Download size={18} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  2. Appuyez sur <strong>Installer l’application</strong> ou{" "}
                  <strong>Ajouter à l’écran d’accueil</strong>.
                </span>
              </li>
            </ol>
          )}

          <Button
            type="button"
            className="min-h-[44px] w-full rounded-xl"
            onClick={() => setGuideOpen(false)}
          >
            Compris
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
