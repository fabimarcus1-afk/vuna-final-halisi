import { createFileRoute } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Sprout,
  ArrowRight,
  Search,
  MessageCircle,
  Send,
  WifiOff,
  RefreshCw,
  Languages,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { pageHead } from '@/lib/vuna';
import { askAgriAssistant } from '@/lib/gemini.functions';
import {
  ASSISTANT_LANGUAGES,
  getAssistantUiCopy,
  getLanguageDisplayLabel,
  getSuggestedQuestions,
  resolveLanguageForApi,
  type BuiltinLanguageCode,
} from '@/lib/assistant-languages';
import {
  addPendingQuestion,
  getPendingQuestions,
  removePendingQuestion,
  type PendingQuestion,
} from '@/lib/offline-queue';
import { toast } from 'sonner';
import beans from '@/assets/beans.jpg';
import chickens from '@/assets/chickens.jpg';

const LANG_STORAGE_KEY = 'vuna_assistant_language';
const CUSTOM_LANG_STORAGE_KEY = 'vuna_assistant_custom_language';

const guides = [
  {
    title: 'Comment planter les haricots ?',
    category: 'Cultures',
    image: beans,
    text: 'Choisissez des semences saines et un sol bien drainé. Semez au début d’une période de pluies régulières, sans eau stagnante. L’espacement dépend de la variété : demandez les recommandations locales à votre agronome. Désherbez tôt et observez les jeunes plants régulièrement.',
  },
  {
    title: 'Pourquoi mes feuilles jaunissent-elles ?',
    category: 'Cultures',
    image: beans,
    text: 'Le jaunissement peut venir d’un excès d’eau, d’un manque de nutriments, de ravageurs ou d’une maladie. Vérifiez l’humidité du sol, la présence de taches et les insectes sous les feuilles. Plusieurs causes se ressemblent : faites examiner la plante avant d’utiliser un produit.',
  },
  {
    title: 'Comment nourrir mes poules ?',
    category: 'Élevage',
    image: chickens,
    text: 'Donnez une ration équilibrée adaptée à l’âge et au type de poules, ainsi qu’une eau propre disponible en permanence. Gardez la mangeoire propre et l’aliment au sec. Les déchets de cuisine ne remplacent pas une ration complète. Un technicien d’élevage peut vous aider à choisir les quantités.',
  },
  {
    title: 'Quand faire vacciner mes animaux ?',
    category: 'Élevage',
    image: chickens,
    text: 'Le calendrier dépend de l’espèce, de l’âge et des maladies présentes dans votre région. Consultez un vétérinaire pour établir le programme de votre élevage. Notez les dates, le produit utilisé et les prochains rendez-vous ; respectez les conditions de conservation des vaccins.',
  },
];

type ChatItem = { role: 'user' | 'model'; text: string };

export const Route = createFileRoute('/conseils')({
  head: () =>
    pageHead(
      'Assistant agricole multilingue',
      'Consultez les conseils agricoles et posez vos questions à l’assistant multilingue VUNA Halisi.',
    ),
  component: Page,
});

function Page() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<'all' | 'Cultures' | 'Élevage' | 'Démarches'>('all');
  const [selected, setSelected] = useState<(typeof guides)[number] | null>(null);
  const [language, setLanguage] = useState<BuiltinLanguageCode>('auto');
  const [customLanguage, setCustomLanguage] = useState('');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [pendingQuestions, setPendingQuestions] = useState<PendingQuestion[]>([]);
  const [asking, setAsking] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(true);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY) as BuiltinLanguageCode | null;
      const savedCustom = window.localStorage.getItem(CUSTOM_LANG_STORAGE_KEY) ?? '';
      if (savedLang && ASSISTANT_LANGUAGES.some((l) => l.code === savedLang)) {
        setLanguage(savedLang);
      }
      if (savedCustom) {
        setCustomLanguage(savedCustom);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function updateLanguage(next: BuiltinLanguageCode) {
    setLanguage(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
    }
  }

  function updateCustomLanguage(next: string) {
    setCustomLanguage(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CUSTOM_LANG_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
    }
  }

  const syncOfflineQuestions = useCallback(async () => {
    const queued = getPendingQuestions();
    if (queued.length === 0) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    setSyncing(true);
    let sent = 0;
    for (const item of queued) {
      try {
        const res = await askAgriAssistant({
          data: { question: item.question, language: item.language },
        });
        if (res.ok) {
          removePendingQuestion(item.localId);
          setMessages((prev) => [
            ...prev,
            { role: 'user', text: item.question },
            { role: 'model', text: res.data.answer },
          ]);
          sent += 1;
        }
      } catch {
        // stop trying until connection is stable
        break;
      }
    }
    setSyncing(false);
    setPendingQuestions(getPendingQuestions());
    if (sent > 0) {
      toast.success(`${sent} question(s) hors connexion envoyée(s) à l’assistant.`);
    }
  }, []);

  useEffect(() => {
    setPendingQuestions(getPendingQuestions());
    if (typeof window === 'undefined') return;
    setOnline(navigator.onLine);
    const onOnline = () => {
      setOnline(true);
      void syncOfflineQuestions();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncOfflineQuestions]);

  const apiLanguage = resolveLanguageForApi(language, customLanguage);
  const ui = getAssistantUiCopy(language);
  const samples = getSuggestedQuestions(language);
  const languageLabel = getLanguageDisplayLabel(language, customLanguage);

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 2 || asking) return;
    setAiError('');

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      addPendingQuestion(trimmed, apiLanguage);
      setPendingQuestions(getPendingQuestions());
      setQuestion('');
      toast.success(
        'Question enregistrée hors connexion. Elle sera envoyée dès le retour d’Internet.',
      );
      return;
    }

    setAsking(true);
    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setQuestion('');

    try {
      const res = await askAgriAssistant({
        data: { question: trimmed, language: apiLanguage, history: messages },
      });
      if (!res.ok) {
        setAiError(res.error);
      } else {
        setMessages([...nextHistory, { role: 'model', text: res.data.answer }]);
      }
    } catch {
      addPendingQuestion(trimmed, apiLanguage);
      setPendingQuestions(getPendingQuestions());
      setAiError(
        'Réseau indisponible : votre question a été sauvegardée localement pour synchronisation.',
      );
    } finally {
      setAsking(false);
    }
  }

  return (
    <main className="page-body">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="icon-tile">
            <Sprout />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold sm:text-3xl">{ui.pageTitle}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{ui.pageSubtitle}</p>
          </div>
        </div>

        <div className="flex w-full flex-col items-stretch gap-2 lg:w-auto lg:items-end">
          <div className="flex flex-wrap items-center gap-1.5">
            {ASSISTANT_LANGUAGES.filter((l) => l.quick).map((lang) => (
              <Button
                key={lang.code}
                type="button"
                variant={language === lang.code ? 'default' : 'outline'}
                className="min-h-[44px] rounded-xl px-3.5 text-xs"
                onClick={() => updateLanguage(lang.code)}
              >
                {lang.code === 'auto' ? 'Auto' : lang.label}
              </Button>
            ))}
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <Select
              value={language}
              onValueChange={(value) => updateLanguage(value as BuiltinLanguageCode)}
            >
              <SelectTrigger aria-label="Choisir la langue de l’assistant" className="min-h-[44px] w-full rounded-xl sm:w-64">
                <Languages size={15} className="mr-1.5 text-primary" />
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

            {language === 'custom' && (
              <input
                aria-label="Nom de votre langue"
                className="form-control w-full sm:w-56"
                maxLength={50}
                value={customLanguage}
                onChange={(e) => updateCustomLanguage(e.target.value)}
                placeholder="Ex. Mashi, Kirega, Fuliiro…"
              />
            )}
          </div>
        </div>
      </div>

      <section className="surface mt-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <MessageCircle size={20} className="text-primary" />
            <h2 className="section-title">{ui.chatHeading}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Langue : {languageLabel}</span>
            {!online && (
              <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                · <WifiOff size={13} />
                {ui.offlineBadge}
              </span>
            )}
          </div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{ui.chatSubheading}</p>
        <p className="mt-2 rounded-xl border border-border bg-secondary/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Informations d’aide pratique uniquement : cet assistant ne remplace pas un diagnostic vétérinaire ou phytosanitaire et ne garantit pas un rendement agricole.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {samples.map((sample) => (
            <Button
              key={sample}
              type="button"
              variant="outline"
              disabled={asking}
              className="min-h-[44px] h-auto whitespace-normal rounded-xl px-3 py-2 text-left text-xs"
              onClick={() => void submitQuestion(sample)}
            >
              {sample}
            </Button>
          ))}
        </div>

        {pendingQuestions.length > 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-secondary/40 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                {pendingQuestions.length} question(s) en attente de réseau
              </span>
              {online && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={syncing}
                  className="min-h-[44px] rounded-xl"
                  onClick={() => void syncOfflineQuestions()}
                >
                  <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
                  Synchroniser
                </Button>
              )}
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
              {pendingQuestions.map((item) => (
                <li key={item.localId}>
                  {item.question} <span className="opacity-70">({item.language})</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {messages.length > 0 && (
          <div className="mt-5 max-h-80 space-y-3 overflow-y-auto rounded-xl border border-border bg-background p-3.5 sm:p-4">
            {messages.map((m, idx) => (
              <div
                key={`${m.role}-${idx}`}
                className={
                  m.role === 'user'
                    ? 'ml-auto max-w-[85%] rounded-2xl bg-primary px-3.5 py-2.5 text-sm text-primary-foreground'
                    : 'mr-auto max-w-[90%] whitespace-pre-line rounded-2xl bg-secondary px-3.5 py-2.5 text-sm leading-relaxed text-foreground'
                }
              >
                {m.text}
              </div>
            ))}
            {asking && (
              <p role="status" className="text-xs text-muted-foreground">
                {ui.thinkingLabel}
              </p>
            )}
          </div>
        )}

        {aiError && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {aiError}
          </p>
        )}

        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(question);
          }}
        >
          <input
            aria-label="Votre question agricole"
            className="form-control flex-1"
            placeholder={ui.placeholder}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={asking}
          />
          <Button
            type="submit"
            disabled={asking || question.trim().length < 2}
            className="min-h-[44px] rounded-xl px-5"
          >
            <Send size={16} />
            {asking ? ui.sendingLabel : online ? ui.sendLabel : ui.saveOfflineLabel}
          </Button>
        </form>
      </section>

      <div className="mt-7 flex items-center gap-3 border-b border-border pb-5">
        <Search size={20} className="shrink-0 text-muted-foreground" />
        <input
          aria-label="Rechercher un conseil"
          className="form-control max-w-xl"
          placeholder={ui.searchPlaceholder}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="my-5 flex flex-wrap gap-2">
        {[
          { key: 'all' as const, label: ui.filterAll },
          { key: 'Cultures' as const, label: ui.filterCrops },
          { key: 'Élevage' as const, label: ui.filterLivestock },
          { key: 'Démarches' as const, label: 'Démarches Vuna' },
        ].map((c) => (
          <Button
            key={c.key}
            variant={category === c.key ? 'default' : 'outline'}
            className="min-h-[44px] rounded-xl"
            onClick={() => setCategory(c.key)}
          >
            {c.label}
          </Button>
        ))}
      </div>
      {selected ? (
        <section className="max-w-3xl">
          <Button variant="link" className="mb-4 min-h-[44px] px-0" onClick={() => setSelected(null)}>
            ← {ui.filterAll}
          </Button>
          <img
            src={selected.image}
            width={944}
            height={704}
            alt={selected.category}
            className="h-56 w-full rounded-2xl object-cover sm:h-64"
          />
          <h2 className="mt-6 text-2xl font-bold">{selected.title}</h2>
          <p className="mt-4 text-base leading-loose">{selected.text}</p>
          {language !== 'fr' && (
            <div className="mt-5">
              <Button
                type="button"
                variant="outline"
                disabled={asking}
                className="min-h-[44px] rounded-xl"
                onClick={() => {
                  const target = selected;
                  setSelected(null);
                  void submitQuestion(
                    `Explique simplement ce conseil dans la langue choisie (${languageLabel}) : "${target.title} — ${target.text}"`,
                  );
                }}
              >
                <Languages size={16} />
                Expliquer ce conseil en {languageLabel}
              </Button>
            </div>
          )}
          <p className="mt-5 text-xs text-muted-foreground">
            Conseil général : adaptez-le avec un spécialiste aux conditions de votre exploitation.
          </p>
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {guides
            .filter(
              (g) =>
                (category === 'all' || g.category === category) &&
                `${g.title} ${g.text}`.toLowerCase().includes(q.toLowerCase()),
            )
            .map((g) => (
              <article className="surface overflow-hidden" key={g.title}>
                <img
                  src={g.image}
                  alt={g.category}
                  width={944}
                  height={704}
                  loading="lazy"
                  className="h-40 w-full object-cover"
                />
                <div className="p-5">
                  <span className="text-xs font-semibold text-primary">{g.category}</span>
                  <h2 className="mt-2 text-lg font-bold">{g.title}</h2>
                  <Button
                    variant="link"
                    className="mt-3 min-h-[44px] p-0"
                    onClick={() => setSelected(g)}
                  >
                    Lire le conseil <ArrowRight />
                  </Button>
                </div>
              </article>
            ))}
        </div>
      )}
    </main>
  );
}