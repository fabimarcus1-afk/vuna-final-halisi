import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Sprout,
  ShieldCheck,
  LogOut,
  ScanFace,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Video,
  VideoOff,
  Upload,
  Lock,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAccount } from '@/components/vuna-shell';
import { LocalityCascade } from '@/components/locality-cascade';
import { supabase } from '@/integrations/supabase/client';
import { pageHead } from '@/lib/vuna';
import { profileSchema } from '@/lib/profile';
import {
  computeLocalKycStatus,
  EMPTY_FARM_PROFILE_DETAILS,
  getFarmProfileDetails,
  KYC_STATUS_LABELS,
  saveFarmProfileDetails,
  type ActivityType,
  type FarmProfileDetails,
} from '@/lib/farm-profile';
import { AdaptiveFarmFields } from '@/components/adaptive-farm-fields';
import {
  captureVideoFrameAsPreparedImage,
  prepareImageForUpload,
  type PreparedImage,
} from '@/lib/image-upload';
import { checkSelfieWithGemini } from '@/lib/gemini.functions';
import { prepareHalisiKyc, prepareHalisiSelfie } from '@/lib/halisi.functions';
import type { SelfiePreviewResponse } from '@/lib/gemini.contracts';
import { PWAInstallButton } from '@/components/pwa-install-button';
import { HalisiReadinessCard } from '@/components/halisi-readiness-card';
import landscape from '@/assets/vuna-welcome-landscape.jpg';

export const Route = createFileRoute('/auth')({
  head: () =>
    pageHead(
      'Identité & compte Vuna Halisi',
      'Connectez-vous ou créez votre compte Vuna Halisi, complétez votre profil agricole et préparez votre dossier KYC.',
    ),
  component: AuthPage,
});

function hasPasswordAuthClient(): boolean {
  const authApi = supabase.auth as unknown as Record<string, unknown>;
  return (
    typeof authApi['signUp'] === 'function' &&
    typeof authApi['signInWithPassword'] === 'function'
  );
}

function AuthPage() {
  const { user, loading } = useAccount();
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [selfiePrechecked, setSelfiePrechecked] = useState(false);

  const kycStatus = computeLocalKycStatus({
    hasProfile: Boolean(user),
    selfiePrechecked,
  });
  const kycMeta = KYC_STATUS_LABELS[kycStatus];

  return (
    <main className="auth-screen">
      <img src={landscape} alt="" width={1536} height={1024} className="welcome-landscape" />
      <div className="auth-content">
        <div className="mb-5 flex w-full items-center justify-between gap-2">
          <Button
            variant="ghost"
            className="min-h-[44px] rounded-xl text-entry-foreground hover:bg-entry-button hover:text-entry-foreground"
            asChild
          >
            <Link to="/">
              <ArrowLeft />
              Retour
            </Link>
          </Button>
          <PWAInstallButton tone="welcome" />
        </div>
        <div className="mb-6 flex items-center gap-3 text-entry-foreground">
          <Sprout size={36} />
          <span className="font-display text-3xl font-bold">
            Vuna <span className="font-normal italic">Halisi</span>
          </span>
        </div>
        <section className="auth-panel">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-primary">
              <ShieldCheck />
              <span className="text-sm font-semibold">Identité & KYC Halisi</span>
            </div>
            <span className="rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-semibold text-foreground">
              État KYC : {kycMeta.label}
            </span>
          </div>

          <div className="mb-5 rounded-xl border border-border bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">Pourquoi ces informations sont-elles demandées ?</p>
            <p className="mt-1">
              Votre compte sécurisé protège vos données d’exploitation. Votre nom, téléphone, localité et activité préparent votre dossier KYC avant l’envoi autorisé vers Halisi.
            </p>
            <p className="mt-1.5 text-[11px] text-foreground/80">
              Statut actuel : <strong>{kycMeta.label}</strong> — {kycMeta.description}
            </p>
          </div>

          {loading ? (
            <p role="status">Chargement du compte…</p>
          ) : user ? (
            <Suspense fallback={<p role="status">Chargement du profil…</p>}>
              <AuthenticatedAccount
                userId={user.id}
                onPrecheckDone={(ok) => setSelfiePrechecked(ok)}
              />
            </Suspense>
          ) : (
            <>
              <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setAuthTab('login')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 font-semibold transition ${
                    authTab === 'login'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Lock size={14} />
                  Se connecter
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('signup')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 font-semibold transition ${
                    authTab === 'signup'
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <UserPlus size={14} />
                  Créer un compte
                </button>
              </div>

              {authTab === 'login' ? (
                <SignInForm onSwitchToSignup={() => setAuthTab('signup')} />
              ) : (
                <SignUpForm onSwitchToLogin={() => setAuthTab('login')} />
              )}
            </>
          )}

          <div className="mt-5">
            <HalisiReadinessCard compact />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Les vérifications biométriques faciales et l’approbation KYC s’effectueront exclusivement via les API officielles Halisi dès qu’elles seront activées côté serveur.
          </p>
        </section>
      </div>
    </main>
  );
}

function SignInForm({ onSwitchToSignup }: { onSwitchToSignup: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!hasPasswordAuthClient()) {
      setError('La connexion par compte distant nécessite la configuration Supabase active.');
      return;
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Indiquez votre adresse e-mail et votre mot de passe.');
      return;
    }

    setBusy(true);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (signInErr || !data.user) {
        setError('Adresse e-mail ou mot de passe incorrect.');
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['profile', data.user.id] });
      await navigate({ to: '/exploitation' });
    } catch {
      setError('Connexion impossible pour le moment. Vérifiez votre connexion Internet.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordReset(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Entrez votre adresse e-mail pour recevoir un lien de récupération.');
      return;
    }
    setBusy(true);
    try {
      const redirectOption =
        typeof window !== 'undefined' ? { redirectTo: `${window.location.origin}/auth` } : {};
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        redirectOption,
      );
      if (resetErr) {
        setError('Impossible d’envoyer le lien de récupération pour le moment.');
      } else {
        setNotice(
          'Si un compte correspond à cette adresse e-mail, un lien de réinitialisation vient d’être envoyé.',
        );
      }
    } catch {
      setError('Service de récupération momentanément indisponible.');
    } finally {
      setBusy(false);
    }
  }

  if (resetMode) {
    return (
      <form onSubmit={handlePasswordReset} className="grid gap-4">
        <h1 className="text-xl font-bold">Récupérer mon compte</h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Saisissez l’adresse e-mail associée à votre compte Vuna Halisi pour recevoir un lien de réinitialisation du mot de passe.
        </p>
        <label className="form-label">
          Adresse e-mail
          <input
            className="form-control"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nom@exemple.com"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-xl bg-secondary p-3 text-xs text-foreground">
            {notice}
          </p>
        )}
        <Button type="submit" disabled={busy} className="min-h-[44px] rounded-xl">
          {busy ? 'Envoi…' : 'Envoyer le lien de récupération'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="min-h-[44px] rounded-xl"
          onClick={() => {
            setResetMode(false);
            setError('');
            setNotice('');
          }}
        >
          Retour à la connexion
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={handleLogin} className="grid gap-4">
      <h1 className="text-xl font-bold">Connexion à mon compte</h1>
      <label className="form-label">
        Adresse e-mail
        <input
          className="form-control"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nom@exemple.com"
        />
      </label>
      <label className="form-label">
        Mot de passe
        <input
          className="form-control"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy} className="min-h-[44px] rounded-xl">
        {busy ? 'Connexion…' : 'Se connecter'}
        <ArrowRight />
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          className="min-h-[44px] font-medium text-primary underline underline-offset-2"
          onClick={() => {
            setResetMode(true);
            setError('');
          }}
        >
          Mot de passe oublié ?
        </button>
        <button
          type="button"
          className="min-h-[44px] font-medium text-muted-foreground hover:text-foreground"
          onClick={onSwitchToSignup}
        >
          Pas encore de compte ? Créer un compte
        </button>
      </div>
    </form>
  );
}

function SignUpForm({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [activity, setActivity] = useState<ActivityType>('culture');
  const [farmDetails, setFarmDetails] = useState<FarmProfileDetails>(EMPTY_FARM_PROFILE_DETAILS);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submitSignup(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!hasPasswordAuthClient()) {
      setError('La création de compte nécessite la configuration Supabase active.');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 8) {
      setError('Utilisez une adresse e-mail valide et un mot de passe d’au moins 8 caractères.');
      return;
    }

    const parsed = profileSchema.safeParse({ full_name: name, phone, village, activity, consent });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Vérifiez vos informations.');
      return;
    }

    setBusy(true);
    try {
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          ...(typeof window !== 'undefined'
            ? { emailRedirectTo: `${window.location.origin}/auth` }
            : {}),
          data: {
            full_name: parsed.data.full_name,
          },
        },
      });

      if (signUpErr) {
        if (signUpErr.message.toLowerCase().includes('already')) {
          setError('Un compte existe déjà avec cette adresse e-mail. Connectez-vous.');
        } else {
          setError('Impossible de créer le compte pour le moment. Vérifiez vos informations.');
        }
        return;
      }

      const userId = signUpData.user?.id;
      if (userId) {
        saveFarmProfileDetails(userId, farmDetails);
      }

      if (signUpData.session && userId) {
        const { error: upsertErr } = await supabase
          .from('profiles')
          .upsert({ id: userId, ...parsed.data });

        if (upsertErr) {
          setError('Compte créé, mais le profil n’a pas encore pu être enregistré.');
          return;
        }
        await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
        await navigate({ to: '/exploitation' });
        return;
      }

      setNotice(
        'Compte créé ! Consultez votre boîte e-mail pour confirmer votre adresse, puis connectez-vous.',
      );
    } catch {
      setError('Impossible de finaliser l’inscription pour le moment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-xl font-bold">Créer mon compte</h1>
      <p className="mb-4 mt-1 text-xs leading-relaxed text-muted-foreground">
        Votre mot de passe est protégé côté serveur. Renseignez votre identité et votre type d’activité (cultivateur, éleveur ou mixte).
      </p>
      <form onSubmit={submitSignup} className="grid gap-3.5">
        <label className="form-label">
          Adresse e-mail
          <input
            className="form-control"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nom@exemple.com"
          />
        </label>
        <label className="form-label">
          Mot de passe (8 caractères minimum)
          <input
            className="form-control"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Choisissez un mot de passe sûr"
          />
        </label>
        <label className="form-label">
          Nom complet
          <input
            className="form-control"
            autoComplete="name"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Jean Mukwege"
          />
        </label>
        <label className="form-label">
          Numéro de téléphone
          <input
            className="form-control"
            type="tel"
            autoComplete="tel"
            required
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Ex. +243 999 000 000"
          />
        </label>
        <LocalityCascade phone={phone} initialVillage="" onLocalityChange={setVillage} />
        <div className="form-label">
          <span id="onboarding-activity-label">Mon activité principale</span>
          <Select value={activity} onValueChange={(v) => setActivity(v as ActivityType)}>
            <SelectTrigger aria-labelledby="onboarding-activity-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="culture">Cultivateur / cultivatrice</SelectItem>
              <SelectItem value="elevage">Éleveur / éleveuse</SelectItem>
              <SelectItem value="mixte">Activité mixte (culture & élevage)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <AdaptiveFarmFields activity={activity} details={farmDetails} onChange={setFarmDetails} />

        <label className="flex items-start gap-3 text-xs leading-relaxed">
          <Checkbox
            checked={consent}
            onCheckedChange={(value) => setConsent(value === true)}
            aria-label="Accepter l’enregistrement du profil"
          />
          <span>J’accepte l’enregistrement de ces informations dans mon compte Vuna Halisi.</span>
        </label>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <div role="status" className="rounded-xl bg-secondary p-3 text-xs text-foreground">
            <p>{notice}</p>
            <Button
              type="button"
              variant="outline"
              className="mt-2 min-h-[44px] w-full rounded-xl"
              onClick={onSwitchToLogin}
            >
              Aller à la connexion
            </Button>
          </div>
        )}

        <Button type="submit" disabled={busy} className="min-h-[44px] rounded-xl">
          {busy ? 'Création du compte…' : 'Créer mon compte'}
          <ArrowRight />
        </Button>
      </form>
    </>
  );
}

function AuthenticatedAccount({
  userId,
  onPrecheckDone,
}: {
  userId: string;
  onPrecheckDone: (ok: boolean) => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: ['profile', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('full_name,phone,village,activity,consent')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw new Error('Impossible de charger le profil.');
      return data;
    },
  });

  const [name, setName] = useState(data?.full_name ?? '');
  const [phone, setPhone] = useState(data?.phone ?? '');
  const [village, setVillage] = useState(data?.village ?? '');
  const [activity, setActivity] = useState<ActivityType>(
    data?.activity === 'elevage' || data?.activity === 'mixte' ? data.activity : 'culture',
  );
  const [farmDetails, setFarmDetails] = useState<FarmProfileDetails>(() =>
    getFarmProfileDetails(userId),
  );
  const [consent, setConsent] = useState(data?.consent ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [kycStatusMessage, setKycStatusMessage] = useState('');
  const [kycBusy, setKycBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const parsed = profileSchema.safeParse({ full_name: name, phone, village, activity, consent });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Vérifiez vos informations.');
      return;
    }
    setBusy(true);
    const { error: upsertErr } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...parsed.data });
    setBusy(false);
    if (upsertErr) {
      setError('Le profil n’a pas pu être enregistré. Veuillez réessayer.');
      return;
    }
    saveFarmProfileDetails(userId, farmDetails);
    await queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    await navigate({ to: '/exploitation' });
  }

  async function submitHalisiKycCheck() {
    setKycStatusMessage('');
    const parsed = profileSchema.safeParse({ full_name: name, phone, village, activity, consent });
    if (!parsed.success) {
      setKycStatusMessage(
        parsed.error.issues[0]?.message ??
          'Complétez d’abord votre nom, téléphone et consentement avant l’envoi KYC.',
      );
      return;
    }
    setKycBusy(true);
    try {
      const [kycRes, selfieRes] = await Promise.all([
        prepareHalisiKyc({
          data: {
            fullName: parsed.data.full_name,
            phone: parsed.data.phone,
            consent: true,
          },
        }),
        prepareHalisiSelfie({
          data: {
            purpose: 'enrollment',
            consent: true,
          },
        }),
      ]);
      setKycStatusMessage(kycRes.message || selfieRes.message);
    } catch {
      setKycStatusMessage(
        'En attente des API officielles Halisi : impossible de contacter le service partenaire pour le moment.',
      );
    } finally {
      setKycBusy(false);
    }
  }

  async function disconnect() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: '/auth', replace: true });
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold">Mon profil & KYC</h1>
        <p className="mb-5 mt-1 text-sm text-muted-foreground">
          Votre identité, votre localité et les détails de votre exploitation (modifiables à tout moment).
        </p>
        <form onSubmit={save} className="grid gap-4">
          <label className="form-label">
            Nom complet
            <input
              className="form-control"
              autoComplete="name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="form-label">
            Numéro de téléphone
            <input
              className="form-control"
              type="tel"
              autoComplete="tel"
              required
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <LocalityCascade
            phone={phone}
            initialVillage={data?.village ?? ''}
            onLocalityChange={setVillage}
          />
          <div className="form-label">
            <span id="activity-label">Mon activité principale</span>
            <Select value={activity} onValueChange={(v) => setActivity(v as ActivityType)}>
              <SelectTrigger aria-labelledby="activity-label">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="culture">Cultivateur / cultivatrice</SelectItem>
                <SelectItem value="elevage">Éleveur / éleveuse</SelectItem>
                <SelectItem value="mixte">Activité mixte (culture & élevage)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <AdaptiveFarmFields
            activity={activity}
            details={farmDetails}
            onChange={setFarmDetails}
            defaultExpanded
          />

          <label className="flex items-start gap-3 text-xs leading-relaxed">
            <Checkbox
              checked={consent}
              onCheckedChange={(value) => setConsent(value === true)}
              aria-label="Accepter l’enregistrement du profil"
            />
            <span>J’accepte l’enregistrement de ces informations dans mon compte Vuna Halisi.</span>
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="min-h-[44px] rounded-xl">
            {busy ? 'Enregistrement…' : 'Enregistrer et ouvrir le tableau de bord'}
            <ArrowRight />
          </Button>
        </form>
      </div>

      <div className="border-t border-border pt-5">
        <SelfiePreparation
          onPrecheckDone={(ok) => {
            onPrecheckDone(ok);
            if (ok) {
              saveFarmProfileDetails(userId, { ...farmDetails, selfiePrechecked: true });
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={kycBusy}
          className="mt-4 min-h-[44px] w-full rounded-xl"
          onClick={() => void submitHalisiKycCheck()}
        >
          <ShieldCheck size={16} />
          {kycBusy ? 'Vérification Halisi…' : 'Préparer / vérifier mon dossier KYC Halisi'}
        </Button>
        {kycStatusMessage && (
          <p role="status" className="mt-3 rounded-xl bg-secondary p-3 text-xs text-foreground">
            {kycStatusMessage}
          </p>
        )}
      </div>

      <Button variant="ghost" className="min-h-[44px] w-full rounded-xl" onClick={disconnect}>
        <LogOut />
        Se déconnecter
      </Button>
    </div>
  );
}

function SelfiePreparation({
  onPrecheckDone,
}: {
  onPrecheckDone: (ok: boolean) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [consent, setConsent] = useState(false);
  const [photo, setPhoto] = useState<PreparedImage | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [previewResult, setPreviewResult] = useState<SelfiePreviewResponse | null>(null);

  function stopCamera() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!cameraActive || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    void videoRef.current.play().catch(() => {
      // autoplay might already be active
    });
  }, [cameraActive]);

  async function startCamera() {
    if (!consent) {
      setError('Veuillez accepter le contrôle technique photo avant d’ouvrir la caméra.');
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError('La caméra en direct n’est pas disponible sur cet appareil. Utilisez « Choisir une photo ».');
      return;
    }
    setError('');
    setPreviewResult(null);
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setError('Accès à la caméra refusé ou indisponible. Vous pouvez choisir une photo existante.');
      stopCamera();
    }
  }

  async function captureFromCamera() {
    if (!videoRef.current) return;
    setError('');
    try {
      const prepared = captureVideoFrameAsPreparedImage(videoRef.current, 800);
      stopCamera();
      setPhoto(prepared);
      setPreviewResult(null);
      if (consent) {
        await verifyQuality(prepared);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de capturer le selfie.');
    }
  }

  async function handleSelectPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    stopCamera();
    setError('');
    setPreviewResult(null);
    try {
      const prepared = await prepareImageForUpload(file, 800);
      setPhoto(prepared);
      if (consent) {
        await verifyQuality(prepared);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger la photo.');
    }
  }

  async function verifyQuality(targetPhoto: PreparedImage) {
    if (!consent) {
      setError('Veuillez accepter le contrôle technique photo avant d’analyser votre selfie.');
      return;
    }
    setChecking(true);
    setError('');
    try {
      const res = await checkSelfieWithGemini({
        data: {
          purpose: 'enrollment',
          imageBase64: targetPhoto.base64,
          mimeType: targetPhoto.mimeType,
          consent: true,
        },
      });
      if (!res.ok) {
        setError(res.error);
      } else {
        setPreviewResult(res.data);
        onPrecheckDone(res.data.suitable);
      }
    } catch {
      setError('Impossible de vérifier la qualité du selfie pour le moment.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <div>
      <h2 className="text-base font-bold">Préparation du selfie KYC</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Prenez un selfie net pour préparer votre vérification d’identité Halisi.
      </p>

      <div
        className="mx-auto my-4 flex h-40 w-32 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-primary bg-secondary text-primary"
        aria-hidden={!photo && !cameraActive}
      >
        {cameraActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full scale-x-[-1] object-cover"
          />
        ) : photo ? (
          <img src={photo.previewUrl} alt="Aperçu du selfie" className="h-full w-full object-cover" />
        ) : (
          <ScanFace size={72} strokeWidth={1} />
        )}
      </div>

      <p role="status" className="mb-3 text-center text-xs text-muted-foreground">
        {cameraActive
          ? 'Caméra active : centrez votre visage puis capturez.'
          : checking
            ? 'Contrôle qualité en cours…'
            : previewResult
              ? previewResult.summary
              : 'Vérification technique du cadrage et de la lumière'}
      </p>

      <label className="mb-3 flex min-h-[44px] items-start gap-3 text-xs leading-relaxed">
        <Checkbox
          checked={consent}
          onCheckedChange={(value) => setConsent(value === true)}
          aria-label="Accepter le contrôle technique du selfie"
        />
        <span>
          J’accepte le contrôle technique de ma photo avant son futur envoi sécurisé vers Halisi.
        </span>
      </label>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={handleSelectPhoto}
      />

      <div className="grid gap-2">
        {cameraActive ? (
          <>
            <Button
              type="button"
              className="h-11 w-full rounded-xl"
              disabled={!consent || checking}
              onClick={() => void captureFromCamera()}
            >
              <Camera />
              Capturer mon selfie
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px] w-full rounded-xl"
              onClick={stopCamera}
            >
              <VideoOff />
              Fermer la caméra
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px] w-full rounded-xl"
              disabled={!consent || checking}
              onClick={() => void startCamera()}
            >
              <Video />
              {photo ? 'Reprendre avec la caméra' : 'Ouvrir la caméra selfie'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px] w-full rounded-xl"
              disabled={!consent || checking}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload />
              Choisir une photo sur l’appareil
            </Button>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs text-destructive">
          {error}
        </p>
      )}

      {previewResult && (
        <div className="mt-3 rounded-xl border border-border bg-secondary/60 p-3 text-xs leading-relaxed">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            {previewResult.suitable ? (
              <CheckCircle2 size={15} className="text-primary" />
            ) : (
              <AlertTriangle size={15} className="text-amber-600" />
            )}
            <span>
              {previewResult.suitable ? 'Qualité conforme pour Halisi' : 'Photo à reprendre'} · Lumière :{' '}
              {previewResult.lighting}
            </span>
          </div>
          <p className="mt-1 text-muted-foreground">{previewResult.feedback}</p>
        </div>
      )}
    </div>
  );
}