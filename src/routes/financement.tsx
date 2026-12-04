import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  ShieldCheck,
  Sparkles,
  WifiOff,
  Send,
  Languages,
  CheckCircle2,
  CircleDashed,
  FileCheck2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ASSISTANT_LANGUAGES,
  getLanguageDisplayLabel,
  resolveLanguageForApi,
  type BuiltinLanguageCode,
} from '@/lib/assistant-languages';
import { affordability, pageHead } from '@/lib/vuna';
import { analyzeCreditWithGemini, converseCreditWithGemini } from '@/lib/gemini.functions';
import { prepareHalisiMicrocredit } from '@/lib/halisi.functions';
import { useAccount } from '@/components/vuna-shell';
import {
  ACTIVITY_LABELS,
  CREDIT_STATUS_LABELS,
  type CreditStatus,
} from '@/lib/farm-profile';
import { HalisiReadinessCard } from '@/components/halisi-readiness-card';
import {
  creditConversationDraftSchema,
  type CreditAnalysisResponse,
  type CreditConversationDraft,
  type CreditFieldKey,
} from '@/lib/gemini.contracts';

export const Route = createFileRoute('/financement')({
  head: () =>
    pageHead(
      'Demande de microcrédit',
      'Accompagnement conversationnel pour votre demande de microcrédit agricole et évaluation du risque.',
    ),
  component: Page,
});

type DraftSnapshot = {
  activity: 'culture' | 'elevage' | 'mixte';
  purpose: string;
  amount: number;
  months: number;
  monthlyIncome: number;
  monthlyExpenses: number;
};

type ChatMessage = {
  id: string;
  role: 'user' | 'model';
  text: string;
};

const DRAFT_KEY = 'vuna_financing_draft';
const LANG_KEY = 'vuna_credit_lang';
const CUSTOM_LANG_KEY = 'vuna_credit_custom_lang';

const INITIAL_ASSISTANT_MESSAGE =
  'Bonjour ! Décrivez-moi votre projet agricole ou d’élevage dans votre langue : votre activité, ce que vous souhaitez financer, le montant et la durée en mois, ainsi que vos revenus et dépenses mensuels.';

const ALL_FIELDS: CreditFieldKey[] = [
  'activity',
  'purpose',
  'amount',
  'months',
  'monthlyIncome',
  'monthlyExpenses',
];

function Page() {
  const [activity, setActivity] = useState<'culture' | 'elevage' | 'mixte'>('culture');
  const [activityConfirmed, setActivityConfirmed] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [amount, setAmount] = useState('');
  const [months, setMonths] = useState('');
  const [income, setIncome] = useState('');
  const [expenses, setExpenses] = useState('');

  const [languageCode, setLanguageCode] = useState<BuiltinLanguageCode>('auto');
  const [customLanguage, setCustomLanguage] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'model', text: INITIAL_ASSISTANT_MESSAGE },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState('');

  const { user } = useAccount();
  const [consent, setConsent] = useState(false);
  const [online, setOnline] = useState(true);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<CreditAnalysisResponse | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [partnerFeedback, setPartnerFeedback] = useState('');
  const [creditStatus] = useState<CreditStatus>('brouillon');
  const [clientRequestId, setClientRequestId] = useState('');

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const existing = window.localStorage.getItem('vuna_credit_request_id');
      if (existing) {
        setClientRequestId(existing);
      } else {
        const nextId = `req-${crypto.randomUUID()}`;
        window.localStorage.setItem('vuna_credit_request_id', nextId);
        setClientRequestId(nextId);
      }
    } catch {
      setClientRequestId('req-local');
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setOnline(navigator.onLine);
    const on = () => setOnline(navigator.onLine);
    window.addEventListener('online', on);
    window.addEventListener('offline', on);

    try {
      const savedLang = window.localStorage.getItem(LANG_KEY) as BuiltinLanguageCode | null;
      if (savedLang && ASSISTANT_LANGUAGES.some((l) => l.code === savedLang)) {
        setLanguageCode(savedLang);
      }
      const savedCustom = window.localStorage.getItem(CUSTOM_LANG_KEY);
      if (savedCustom) setCustomLanguage(savedCustom);

      const saved = window.localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsedDraft = creditConversationDraftSchema.safeParse(JSON.parse(saved));
        if (parsedDraft.success) {
          const d = parsedDraft.data;
          if (d.activity) {
            setActivity(d.activity);
            setActivityConfirmed(true);
          }
          if (d.purpose) setPurpose(d.purpose);
          if (typeof d.amount === 'number') setAmount(String(d.amount));
          if (typeof d.months === 'number') setMonths(String(d.months));
          if (typeof d.monthlyIncome === 'number') setIncome(String(d.monthlyIncome));
          if (typeof d.monthlyExpenses === 'number') setExpenses(String(d.monthlyExpenses));
        }
      }
    } catch {
      // ignore invalid saved state
    }

    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', on);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(LANG_KEY, languageCode);
      window.localStorage.setItem(CUSTOM_LANG_KEY, customLanguage);
    } catch {
      // ignore storage errors
    }
  }, [languageCode, customLanguage]);

  const parsedFields = useMemo(() => {
    const trimmedPurpose = purpose.trim();
    const numAmount = amount.trim() === '' ? NaN : Number(amount);
    const numMonths = months.trim() === '' ? NaN : Number(months);
    const numIncome = income.trim() === '' ? NaN : Number(income);
    const numExpenses = expenses.trim() === '' ? NaN : Number(expenses);

    const hasAmount = Number.isFinite(numAmount) && numAmount > 0;
    const hasMonths = Number.isInteger(numMonths) && numMonths >= 1 && numMonths <= 120;
    const hasIncome = Number.isFinite(numIncome) && numIncome >= 0;
    const hasExpenses = Number.isFinite(numExpenses) && numExpenses >= 0;
    const hasPurpose = trimmedPurpose.length >= 3;

    const missing: CreditFieldKey[] = [];
    if (!activityConfirmed && !hasPurpose) missing.push('activity');
    if (!hasPurpose) missing.push('purpose');
    if (!hasAmount) missing.push('amount');
    if (!hasMonths) missing.push('months');
    if (!hasIncome) missing.push('monthlyIncome');
    if (!hasExpenses) missing.push('monthlyExpenses');

    const ready = hasPurpose && hasAmount && hasMonths && hasIncome && hasExpenses;

    const snapshot: DraftSnapshot | null = ready
      ? {
          activity,
          purpose: trimmedPurpose,
          amount: numAmount,
          months: numMonths,
          monthlyIncome: numIncome,
          monthlyExpenses: numExpenses,
        }
      : null;

    const result = snapshot
      ? affordability(
          snapshot.monthlyIncome,
          snapshot.monthlyExpenses,
          snapshot.amount,
          snapshot.months,
        )
      : null;

    const currentDraft: CreditConversationDraft = {
      ...(activityConfirmed || hasPurpose ? { activity } : {}),
      ...(trimmedPurpose ? { purpose: trimmedPurpose } : {}),
      ...(hasAmount ? { amount: numAmount } : {}),
      ...(hasMonths ? { months: numMonths } : {}),
      ...(hasIncome ? { monthlyIncome: numIncome } : {}),
      ...(hasExpenses ? { monthlyExpenses: numExpenses } : {}),
    };

    const filledCount = ALL_FIELDS.length - missing.length;

    return {
      missing,
      ready,
      snapshot,
      result,
      currentDraft,
      filledCount,
    };
  }, [activity, activityConfirmed, purpose, amount, months, income, expenses]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(parsedFields.currentDraft));
    } catch {
      // ignore storage errors
    }
  }, [parsedFields.currentDraft]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, chatBusy]);

  const apiLanguage = resolveLanguageForApi(languageCode, customLanguage);
  const quickLanguages = ASSISTANT_LANGUAGES.filter((l) => l.quick);

  const quickSuggestions = useMemo(() => {
    if (parsedFields.filledCount === 0) {
      return [
        'Je cultive des haricots à Kabare, je veux 300 USD sur 6 mois, je gagne 200 USD et je dépense 120 USD par mois',
        'Cultures',
        'Élevage',
        'Activité mixte',
      ];
    }
    const items: string[] = [];
    if (parsedFields.missing.includes('activity')) {
      items.push('Mon activité est la culture', 'Je fais de l’élevage', 'Activité mixte');
    }
    if (parsedFields.missing.includes('purpose')) {
      items.push('Acheter des semences améliorées', 'Acheter des chèvres ou volailles');
    }
    if (parsedFields.missing.includes('amount')) {
      items.push('Je souhaite 250 USD', 'Je souhaite 500 USD');
    }
    if (parsedFields.missing.includes('months')) {
      items.push('Sur 6 mois', 'Sur 12 mois');
    }
    if (parsedFields.missing.includes('monthlyIncome')) {
      items.push('Mes revenus sont de 180 USD par mois');
    }
    if (parsedFields.missing.includes('monthlyExpenses')) {
      items.push('Mes dépenses sont de 110 USD par mois');
    }
    if (items.length === 0) {
      items.push('Mon projet est-il risqué ?', 'Comment améliorer ma capacité de remboursement ?');
    }
    return items.slice(0, 4);
  }, [parsedFields.filledCount, parsedFields.missing]);

  async function sendConversationMessage(rawText?: string) {
    const text = (rawText ?? chatInput).trim();
    if (!text || chatBusy) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setChatError(
        'Vous êtes hors connexion. Complétez le dossier manuellement à droite : il reste enregistré sur votre appareil.',
      );
      return;
    }

    setChatError('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const nextHistory = messages
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, text: m.text }))
      .slice(-16);

    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) setChatInput('');
    setChatBusy(true);

    try {
      const res = await converseCreditWithGemini({
        data: {
          message: text,
          language: apiLanguage,
          currentDraft: parsedFields.currentDraft,
          history: nextHistory,
        },
      });

      if (!res.ok) {
        setChatError(res.error);
        return;
      }

      const { reply, extractedDraft } = res.data;
      setMessages((prev) => [
        ...prev,
        { id: `m-${Date.now()}`, role: 'model', text: reply },
      ]);

      if (extractedDraft.activity) {
        setActivity(extractedDraft.activity);
        setActivityConfirmed(true);
      }
      if (extractedDraft.purpose) setPurpose(extractedDraft.purpose);
      if (typeof extractedDraft.amount === 'number') setAmount(String(extractedDraft.amount));
      if (typeof extractedDraft.months === 'number') setMonths(String(extractedDraft.months));
      if (typeof extractedDraft.monthlyIncome === 'number') {
        setIncome(String(extractedDraft.monthlyIncome));
      }
      if (typeof extractedDraft.monthlyExpenses === 'number') {
        setExpenses(String(extractedDraft.monthlyExpenses));
      }
      setAiAnalysis(null);
      setAiError('');
    } catch {
      setChatError('Impossible de joindre l’assistant de microcrédit pour le moment.');
    } finally {
      setChatBusy(false);
    }
  }

  async function runGeminiAnalysis() {
    if (!parsedFields.snapshot || !consent || aiBusy) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAiError(
        'Votre brouillon est sauvegardé hors connexion. Une connexion Internet est nécessaire pour lancer l’évaluation détaillée.',
      );
      return;
    }
    setAiBusy(true);
    setAiError('');
    setAiAnalysis(null);
    try {
      const res = await analyzeCreditWithGemini({
        data: {
          activity: parsedFields.snapshot.activity,
          purpose: parsedFields.snapshot.purpose,
          amount: parsedFields.snapshot.amount,
          currency: 'USD',
          monthlyIncome: parsedFields.snapshot.monthlyIncome,
          monthlyExpenses: parsedFields.snapshot.monthlyExpenses,
          consent: true,
          language: apiLanguage,
        },
      });
      if (!res.ok) {
        setAiError(res.error);
      } else {
        setAiAnalysis(res.data);
      }
    } catch {
      setAiError('Impossible de préparer l’évaluation du risque pour le moment.');
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <main className="page-body">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Demande de microcrédit</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Préparez votre dossier agricole, consultez le calcul transparent de capacité et vérifiez votre récapitulatif avant toute soumission Halisi.
          </p>
        </div>
        {!online && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <WifiOff size={13} />
            Brouillon disponible hors connexion
          </span>
        )}
      </div>

      <section
        aria-label="Statut officiel de la demande et conditions"
        className="surface mt-5 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">
            Statut officiel du dossier partenaire :{' '}
            <strong className="text-primary">{CREDIT_STATUS_LABELS[creditStatus]}</strong>
          </span>
          <span className="text-[11px] text-muted-foreground">
            En attente d’activation des API Halisi
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
          {(['brouillon', 'soumis', 'en_etude', 'accepte', 'refuse'] as const).map((statusKey) => (
            <span
              key={statusKey}
              className={`rounded-lg px-2.5 py-1 font-medium ${
                creditStatus === statusKey
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground'
              }`}
            >
              {CREDIT_STATUS_LABELS[statusKey]}
            </span>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          <strong>Informations demandées par le partenaire :</strong> type d’activité (cultivateur, éleveur ou mixte), justification du projet, montant souhaité, durée en mois, revenus et dépenses mensuels déclarés, ainsi que votre consentement explicite. Aucune décision ou approbation automatique n’est générée par l’application.
        </p>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <section className="surface flex flex-col p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="icon-tile">
                <Sparkles />
              </div>
              <div>
                <h2 className="section-title text-lg">Assistant microcrédit</h2>
                <p className="text-xs text-muted-foreground">
                  Langue active : {getLanguageDisplayLabel(languageCode, customLanguage)}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold tabular-nums text-primary">
              Dossier · {parsedFields.filledCount} / {ALL_FIELDS.length}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Languages size={13} />
              Langue :
            </span>
            {quickLanguages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguageCode(lang.code)}
                className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium transition ${
                  languageCode === lang.code
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-foreground hover:bg-secondary/80'
                }`}
              >
                {lang.code === 'auto' ? 'Auto' : lang.label}
              </button>
            ))}
            <div className="w-full sm:w-44">
              <Select
                value={languageCode}
                onValueChange={(value) => setLanguageCode(value as BuiltinLanguageCode)}
              >
                <SelectTrigger className="min-h-[44px] rounded-xl text-xs" aria-label="Choisir une langue">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSISTANT_LANGUAGES.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {languageCode === 'custom' && (
            <input
              className="form-control mt-2 text-xs"
              value={customLanguage}
              onChange={(e) => setCustomLanguage(e.target.value)}
              placeholder="Entrez votre langue (ex. Mashi, Kirega, Nande…)"
            />
          )}

          <div className="mt-4 flex max-h-[340px] flex-1 flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-background/60 p-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'self-end bg-primary text-primary-foreground'
                    : 'self-start bg-secondary text-foreground'
                }`}
              >
                {msg.text}
              </div>
            ))}
            {chatBusy && (
              <div className="self-start rounded-2xl bg-secondary px-3.5 py-2 text-xs text-muted-foreground">
                Analyse de vos informations…
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {quickSuggestions.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={chatBusy}
                onClick={() => void sendConversationMessage(chip)}
                className="min-h-[44px] rounded-xl border border-border bg-background px-3 py-2 text-left text-xs text-muted-foreground transition hover:border-primary hover:text-foreground"
              >
                {chip}
              </button>
            ))}
          </div>

          {chatError && (
            <p role="alert" className="mt-3 text-xs text-destructive">
              {chatError}
            </p>
          )}

          <form
            className="mt-3 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void sendConversationMessage();
            }}
          >
            <input
              className="form-control flex-1"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Expliquez votre besoin, revenus, dépenses…"
              disabled={chatBusy}
            />
            <Button type="submit" className="min-h-[44px] rounded-xl px-5" disabled={chatBusy || !chatInput.trim()}>
              <Send size={16} />
              Envoyer
            </Button>
          </form>
        </section>

        <section className="space-y-6">
          <div className="surface p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="icon-tile">
                  <Wallet />
                </div>
                <h2 className="section-title text-lg">Dossier financier en direct</h2>
              </div>
              {parsedFields.ready ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  <CheckCircle2 size={14} /> Complet
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <CircleDashed size={14} /> À compléter
                </span>
              )}
            </div>

            <div className="grid gap-3.5">
              <label className="form-label">
                Activité
                <select
                  className="form-control"
                  value={activity}
                  onChange={(e) => {
                    setActivity(e.target.value as 'culture' | 'elevage' | 'mixte');
                    setActivityConfirmed(true);
                    setAiAnalysis(null);
                  }}
                >
                  <option value="culture">Cultures</option>
                  <option value="elevage">Élevage</option>
                  <option value="mixte">Activité mixte</option>
                </select>
              </label>

              <label className="form-label">
                Objet du microcrédit
                <input
                  name="purpose"
                  className="form-control"
                  value={purpose}
                  onChange={(e) => {
                    setPurpose(e.target.value);
                    setAiAnalysis(null);
                  }}
                  placeholder="Ex. Semences de haricots ou chèvres"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="form-label">
                  Montant (USD)
                  <input
                    min="1"
                    type="number"
                    name="amount"
                    className="form-control"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setAiAnalysis(null);
                    }}
                    placeholder="300"
                  />
                </label>
                <label className="form-label">
                  Durée (mois)
                  <input
                    min="1"
                    max="120"
                    type="number"
                    name="months"
                    className="form-control"
                    value={months}
                    onChange={(e) => {
                      setMonths(e.target.value);
                      setAiAnalysis(null);
                    }}
                    placeholder="6"
                  />
                </label>
                <label className="form-label">
                  Revenus / mois (USD)
                  <input
                    min="0"
                    type="number"
                    name="income"
                    className="form-control"
                    value={income}
                    onChange={(e) => {
                      setIncome(e.target.value);
                      setAiAnalysis(null);
                    }}
                    placeholder="200"
                  />
                </label>
                <label className="form-label">
                  Dépenses / mois (USD)
                  <input
                    min="0"
                    type="number"
                    name="expenses"
                    className="form-control"
                    value={expenses}
                    onChange={(e) => {
                      setExpenses(e.target.value);
                      setAiAnalysis(null);
                    }}
                    placeholder="120"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="surface p-4 sm:p-5">
            <h2 className="section-title text-lg">Évaluation du risque et capacité</h2>
            {parsedFields.result && parsedFields.snapshot ? (
              <div className="mt-4">
                <p className="text-xs text-muted-foreground">
                  Disponible chaque mois après dépenses
                </p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-primary">
                  {parsedFields.result.available.toFixed(2)} USD
                </p>
                <p className="mt-3 text-sm tabular-nums">
                  Remboursement estimé du capital :{' '}
                  <strong>{parsedFields.result.installment.toFixed(2)} USD / mois</strong>
                </p>
                <div className="mt-4 rounded-xl bg-secondary p-3.5">
                  <h3 className="text-sm font-bold">
                    {parsedFields.result.covered
                      ? 'Le capital semble couvert par votre budget'
                      : 'Votre budget demande de la prudence'}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed">
                    {parsedFields.result.covered
                      ? 'Prévoyez aussi une réserve pour les imprévus, les intérêts et les frais éventuels.'
                      : 'Envisagez un montant plus faible, une durée plus longue ou une réduction des dépenses essentielles.'}
                  </p>
                </div>

                <div className="mt-5 border-t border-border pt-4">
                  <label className="mb-3 flex min-h-[44px] items-start gap-3 text-xs leading-relaxed">
                    <Checkbox
                      checked={consent}
                      onCheckedChange={(value) => setConsent(value === true)}
                      aria-label="Accepter l’analyse préparatoire et la revue du dossier"
                    />
                    <span>
                      J’accepte de préparer et d’analyser ces informations agricoles et financières (aucun envoi au partenaire tant que les API Halisi ne sont pas activées).
                    </span>
                  </label>
                  <div className="grid gap-2.5">
                    <Button
                      type="button"
                      className="min-h-[44px] w-full rounded-xl"
                      disabled={!consent || aiBusy}
                      onClick={() => void runGeminiAnalysis()}
                    >
                      <Sparkles size={16} />
                      {aiBusy
                        ? 'Analyse en cours…'
                        : 'Analyser la cohérence du budget (indicatif)'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-[44px] w-full rounded-xl"
                      disabled={!consent}
                      onClick={() => {
                        setPartnerFeedback('');
                        setReviewOpen(true);
                      }}
                    >
                      <FileCheck2 size={16} />
                      Vérifier le récapitulatif avant soumission
                    </Button>
                  </div>

                  {aiError && (
                    <p role="alert" className="mt-3 text-xs text-destructive">
                      {aiError}
                    </p>
                  )}

                  {aiAnalysis && (
                    <div className="mt-4 rounded-xl border border-border bg-background p-4 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">Analyse budgétaire indicative</span>
                        <span className="text-xs font-semibold text-primary">
                          {aiAnalysis.readinessLevel === 'solide'
                            ? 'Capacité favorable (indicatif)'
                            : aiAnalysis.readinessLevel === 'prudent'
                              ? 'Prudence recommandée (indicatif)'
                              : 'Dossier à consolider (indicatif)'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Ceci n’est pas un score officiel ni une décision d’octroi de crédit.
                      </p>
                      <p className="mt-2 text-xs leading-relaxed">{aiAnalysis.summary}</p>
                      {aiAnalysis.strengths.length > 0 && (
                        <>
                          <p className="mt-3 text-xs font-semibold text-primary">Points forts</p>
                          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs">
                            {aiAnalysis.strengths.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </>
                      )}
                      {aiAnalysis.risks.length > 0 && (
                        <>
                          <p className="mt-3 text-xs font-semibold text-muted-foreground">
                            Facteurs de risque identifiés
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                            {aiAnalysis.risks.map((r) => (
                              <li key={r}>{r}</li>
                            ))}
                          </ul>
                        </>
                      )}
                      {aiAnalysis.recommendations.length > 0 && (
                        <>
                          <p className="mt-3 text-xs font-semibold text-foreground">
                            Conseils adaptés
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs font-medium">
                            {aiAnalysis.recommendations.map((rec) => (
                              <li key={rec}>{rec}</li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Répondez à l’assistant à gauche ou remplissez les 6 champs ci-dessus pour calculer votre capacité mensuelle et préparer votre récapitulatif.
              </p>
            )}

            <div className="mt-5 space-y-3 border-t border-border pt-4">
              <HalisiReadinessCard compact />
              <div className="flex items-start gap-3">
                <ShieldCheck className="shrink-0 text-primary" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Transparence : simulation basée uniquement sur le capital (montant ÷ durée) et les chiffres que vous avez déclarés, hors intérêts et frais. L’analyse de risque officielle et la décision appartiennent exclusivement au partenaire Halisi.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent>
          <DialogTitle>Récapitulatif des informations déclarées</DialogTitle>
          <DialogDescription>
            Vérifiez chaque élément avant toute future transmission officielle au partenaire Halisi.
          </DialogDescription>
          {parsedFields.snapshot && parsedFields.result && (
            <div className="grid gap-3 text-xs">
              <div className="rounded-xl border border-border bg-secondary/35 p-3.5 space-y-1.5">
                <p>
                  <strong>Activité :</strong> {ACTIVITY_LABELS[parsedFields.snapshot.activity]}
                </p>
                <p>
                  <strong>Objet / justification :</strong> {parsedFields.snapshot.purpose}
                </p>
                <p>
                  <strong>Montant souhaité :</strong> {parsedFields.snapshot.amount} USD sur{' '}
                  {parsedFields.snapshot.months} mois
                </p>
                <p>
                  <strong>Revenus / dépenses mensuels déclarés :</strong>{' '}
                  {parsedFields.snapshot.monthlyIncome} USD / {parsedFields.snapshot.monthlyExpenses} USD
                </p>
                <p>
                  <strong>Disponible mensuel estimé :</strong>{' '}
                  {parsedFields.result.available.toFixed(2)} USD (remboursement capital :{' '}
                  {parsedFields.result.installment.toFixed(2)} USD/mois)
                </p>
                <p className="text-muted-foreground">
                  <strong>Référence unique anti-doublon :</strong> {clientRequestId}
                </p>
              </div>

              <p className="leading-relaxed text-muted-foreground">
                Tant que les API officielles Halisi ne sont pas connectées, votre demande reste au statut <strong>Brouillon</strong> et aucune donnée financière n’est envoyée à un prêteur.
              </p>

              {partnerFeedback && (
                <p role="status" className="rounded-xl border border-border bg-secondary p-3 font-medium text-foreground">
                  {partnerFeedback}
                </p>
              )}

              <Button
                type="button"
                className="min-h-[44px] rounded-xl"
                disabled={submitBusy}
                onClick={async () => {
                  if (!parsedFields.snapshot) return;
                  if (!user) {
                    setPartnerFeedback(
                      'Dossier conservé localement au statut Brouillon. Connectez votre profil sur « Identité & KYC » dès que la passerelle Halisi sera activée.',
                    );
                    return;
                  }
                  setSubmitBusy(true);
                  try {
                    const res = await prepareHalisiMicrocredit({
                      data: {
                        activity: parsedFields.snapshot.activity,
                        purpose: parsedFields.snapshot.purpose,
                        amount: parsedFields.snapshot.amount,
                        currency: 'USD',
                        monthlyIncome: parsedFields.snapshot.monthlyIncome,
                        monthlyExpenses: parsedFields.snapshot.monthlyExpenses,
                        consent: true,
                      },
                    });
                    setPartnerFeedback(res.message);
                  } catch {
                    setPartnerFeedback(
                      'La passerelle partenaire Halisi est en attente de configuration. Votre brouillon reste sauvegardé.',
                    );
                  } finally {
                    setSubmitBusy(false);
                  }
                }}
              >
                {submitBusy
                  ? 'Vérification de la passerelle…'
                  : 'Vérifier et préparer l’envoi Halisi'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}