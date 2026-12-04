import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { Home, Sprout, MessageCircle, Wallet, Wifi, Leaf, CircleHelp, LogOut, ShieldCheck } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { PWAInstallButton } from '@/components/pwa-install-button';
import { OfflineIndicator } from '@/components/offline-indicator';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { navItems } from '@/lib/vuna';
import { toast } from 'sonner';

const AccountContext = createContext<{ user: User | null; loading: boolean; signIn: () => void }>({
  user: null,
  loading: true,
  signIn: () => {},
});

export const useAccount = () => useContext(AccountContext);

const icons = {
  home: Home,
  shield: ShieldCheck,
  sprout: Sprout,
  message: MessageCircle,
  wallet: Wallet,
};

export function VunaShell({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const online = useOnlineStatus();
  const pathname = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  function signIn() {
    void navigate({ to: '/auth' });
  }

  const desktopNav = navItems.map((item) => {
    const Icon = icons[item.icon];
    return (
      <Link
        key={item.to}
        to={item.to}
        aria-current={pathname === item.to ? 'page' : undefined}
        className={`nav-item ${pathname === item.to ? 'active' : ''}`}
      >
        <Icon size={19} />
        <span>{item.label}</span>
      </Link>
    );
  });

  const mobileNav = navItems.map((item) => {
    const Icon = icons[item.icon];
    const active = pathname === item.to;
    return (
      <Link
        key={item.to}
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className={`nav-item ${active ? 'active' : ''}`}
      >
        <Icon size={21} strokeWidth={active ? 2.3 : 1.8} />
        <span className="truncate">{item.mobileLabel}</span>
      </Link>
    );
  });

  if (pathname === '/' || pathname === '/auth') {
    return (
      <AccountContext.Provider value={{ user, loading, signIn }}>
        {children}
      </AccountContext.Provider>
    );
  }

  const currentPageLabel = navItems.find((n) => n.to === pathname)?.label ?? 'VUNA Halisi';

  return (
    <AccountContext.Provider value={{ user, loading, signIn }}>
      <aside className="app-sidebar">
        <Link to="/" className="mb-10 flex items-center gap-2.5 px-3">
          <span className="text-primary">
            <Sprout size={36} strokeWidth={1.8} />
          </span>
          <span className="font-display text-[25px] font-bold">
            VUNA
            <span className="block text-[10px] font-medium text-muted-foreground">
              HALISI · CULTIVER • ÉLEVER • PROSPÉRER
            </span>
          </span>
        </Link>
        <p className="eyebrow mb-3 px-3">MON ESPACE</p>
        <nav className="space-y-1">{desktopNav}</nav>
        <div className="mt-auto space-y-3">
          <PWAInstallButton className="w-full justify-start" />
          <div className="border-t border-border pt-4">
            <div className="flex items-center gap-2 px-3 text-xs text-primary">
              <Wifi size={15} />
              {online ? 'Connecté' : 'Hors connexion'}
            </div>
            <p className="mt-2 px-3 text-[11px] text-muted-foreground">
              Accompagnement agro-pastoral, identité Halisi et microcrédit responsable.
            </p>
          </div>
          <Button
            variant="ghost"
            className="min-h-[44px] w-full justify-start text-muted-foreground"
            onClick={() =>
              toast('Accompagnement Halisi Finance : utilisez l’assistant ou votre profil.')
            }
          >
            <CircleHelp />
            Besoin d’aide ?
          </Button>
        </div>
      </aside>

      <div className="app-main">
        <OfflineIndicator />
        <header className="app-header">
          <div className="flex min-w-0 items-center gap-2.5 text-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary md:hidden">
              <Sprout size={19} />
            </span>
            <div className="min-w-0">
              <span className="hidden text-muted-foreground sm:inline">Mon espace / </span>
              <span className="block truncate font-display text-base font-bold sm:inline sm:text-sm sm:font-semibold">
                {currentPageLabel}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PWAInstallButton className="md:hidden" />
            <Button
              variant="ghost"
              onClick={() => (user ? void supabase.auth.signOut() : signIn())}
              className="min-h-[44px] rounded-xl px-2"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary text-primary">
                <Leaf size={17} />
              </span>
              <span className="hidden text-xs sm:block">
                {user ? 'Déconnexion' : 'Identité Halisi'}
              </span>
              {user ? <LogOut size={15} /> : <ShieldCheck size={15} />}
            </Button>
          </div>
        </header>
        {children}
      </div>

      <nav aria-label="Navigation principale" className="mobile-nav">
        {mobileNav}
      </nav>
    </AccountContext.Provider>
  );
}