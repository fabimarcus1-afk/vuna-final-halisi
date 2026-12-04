import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import landscape from '@/assets/vuna-welcome-landscape.jpg';
import { GoatFingerprint } from '@/components/goat-fingerprint';
import { Leaf } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { WelcomeReminders } from '@/components/welcome-reminders';
import { PWAInstallButton } from '@/components/pwa-install-button';

export function VunaWelcome() {
  const navigate = useNavigate();
  const [pressing, setPressing] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(false);

  async function enterApplication() {
    if (pending.current) return;
    pending.current = true;
    setPressing(true);
    setMessage('');
    try {
      await new Promise<void>(resolve => window.setTimeout(resolve, 500));
      await navigate({ to: '/auth' });
    } catch {
      setMessage('Impossible de préparer l’accès. Vous pouvez réessayer.');
    } finally {
      pending.current = false;
      setPressing(false);
    }
  }

  return (
    <main className="welcome-screen">
      <img src={landscape} alt="" width={1536} height={1024} className="welcome-landscape" />
      <div className="welcome-install-slot">
        <PWAInstallButton tone="welcome" />
      </div>
      <WelcomeReminders />
      <div className="welcome-content">
        <div className="welcome-brand">
          <h1 className="welcome-name"><span className="welcome-initial">V<Leaf aria-hidden="true" /></span>una</h1>
          <div className="welcome-brand-curve" aria-hidden="true" />
          <div className="welcome-subtitle"><span aria-hidden="true" /><span>Halisi</span><span aria-hidden="true" /></div>
          <p className="mt-2.5 text-xs font-medium tracking-wide text-entry-foreground/85">
            Cultiver • Élever • Prospérer
          </p>
        </div>
        <Button
          variant="ghost"
          className={`welcome-entry-button ${pressing ? 'is-pressing' : ''}`}
          aria-label="Entrer dans Vuna Halisi"
          aria-describedby={message ? 'biometric-status' : undefined}
          aria-busy={pressing}
          disabled={pressing}
          onClick={enterApplication}
        ><GoatFingerprint /></Button>
        <p id="biometric-status" role="status" className={`welcome-entry-status ${message ? 'has-message' : ''}`}>{message}</p>
      </div>
    </main>
  );
}