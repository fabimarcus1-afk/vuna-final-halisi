export type BuiltinLanguageCode =
  | 'auto'
  | 'fr'
  | 'sw'
  | 'ln'
  | 'tsh'
  | 'kg'
  | 'rw'
  | 'rn'
  | 'en'
  | 'custom';

export type AssistantLanguageOption = {
  code: BuiltinLanguageCode;
  label: string;
  quick?: boolean;
};

export const ASSISTANT_LANGUAGES: AssistantLanguageOption[] = [
  { code: 'auto', label: 'Auto (langue de ma question)', quick: true },
  { code: 'fr', label: 'Français', quick: true },
  { code: 'sw', label: 'Kiswahili', quick: true },
  { code: 'ln', label: 'Lingala', quick: true },
  { code: 'en', label: 'English', quick: true },
  { code: 'tsh', label: 'Tshiluba' },
  { code: 'kg', label: 'Kikongo' },
  { code: 'rw', label: 'Kinyarwanda' },
  { code: 'rn', label: 'Kirundi' },
  { code: 'custom', label: 'Autre langue (Mashi, Kirega…)' },
];

export type AssistantUiCopy = {
  pageTitle: string;
  pageSubtitle: string;
  chatHeading: string;
  chatSubheading: string;
  placeholder: string;
  sendLabel: string;
  saveOfflineLabel: string;
  sendingLabel: string;
  thinkingLabel: string;
  offlineBadge: string;
  searchPlaceholder: string;
  filterAll: string;
  filterCrops: string;
  filterLivestock: string;
};

const UI_COPY: Record<'fr' | 'sw' | 'ln' | 'rw' | 'en', AssistantUiCopy> = {
  fr: {
    pageTitle: 'Assistant agricole',
    pageSubtitle: 'Les bons gestes pour votre terre et votre élevage, dans votre langue.',
    chatHeading: 'Poser une question à l’assistant (Gemini)',
    chatSubheading:
      'Conseils simples pour cultures, élevage, parcelle, rendement et équilibre travail/repos.',
    placeholder: 'Posez votre question dans n’importe quelle langue…',
    sendLabel: 'Demander',
    saveOfflineLabel: 'Sauvegarder',
    sendingLabel: 'Envoi…',
    thinkingLabel: 'Réflexion en cours…',
    offlineBadge: 'Hors connexion — questions sauvegardées localement',
    searchPlaceholder: 'Haricots, feuilles jaunes, alimentation…',
    filterAll: 'Tous',
    filterCrops: 'Cultures',
    filterLivestock: 'Élevage',
  },
  sw: {
    pageTitle: 'Msaidizi wa kilimo',
    pageSubtitle: 'Mbinu bora kwa shamba lako na mifugo yako, kwa lugha yako.',
    chatHeading: 'Uliza msaidizi wa kilimo (Gemini)',
    chatSubheading: 'Ushauri rahisi wa kilimo, ufugaji, udongo, mavuno na muda wa kupumzika.',
    placeholder: 'Andika swali lako kuhusu kilimo au mifugo…',
    sendLabel: 'Uliza',
    saveOfflineLabel: 'Hifadhi',
    sendingLabel: 'Inatuma…',
    thinkingLabel: 'Inafikiri…',
    offlineBadge: 'Nje ya mtandao — maswali yamehifadhiwa',
    searchPlaceholder: 'Maharagwe, majani ya manjano, chakula cha kuku…',
    filterAll: 'Yote',
    filterCrops: 'Mazao',
    filterLivestock: 'Mifugo',
  },
  ln: {
    pageTitle: 'Mosungi ya bilanga',
    pageSubtitle: 'Toli ya malamu mpo na bilanga mpe bibwele na yo, na monoko na yo.',
    chatHeading: 'Tuna mosungi ya bilanga (Gemini)',
    chatSubheading: 'Toli ya pɛtɛɛ mpo na kolona, kobokola bibwele, mpe kobakisa mbuma.',
    placeholder: 'Koma motuna na yo awa na Lingala…',
    sendLabel: 'Tinda',
    saveOfflineLabel: 'Bomba',
    sendingLabel: 'Ezali kotinda…',
    thinkingLabel: 'Ezali kokanisa…',
    offlineBadge: 'Internet ezali te — mituna ebombami awa',
    searchPlaceholder: 'Madesu, nkasa ya langi ya mosaka, bilei ya nsoso…',
    filterAll: 'Nyonso',
    filterCrops: 'Bilanga',
    filterLivestock: 'Bibwele',
  },
  rw: {
    pageTitle: 'Umufasha w’ubuhinzi',
    pageSubtitle: 'Inama nziza ku buhinzi n’ubworozi mu rurimi rwawe.',
    chatHeading: 'Baza umufasha w’ubuhinzi (Gemini)',
    chatSubheading: 'Inama zoroshye ku bihingwa, amatungo, umusaruro n’ikiruhuko.',
    placeholder: 'Andika ikibazo cyawe mu Kinyarwanda…',
    sendLabel: 'Baza',
    saveOfflineLabel: 'Bika',
    sendingLabel: 'Birimo koherezwa…',
    thinkingLabel: 'Birimo gutegurwa…',
    offlineBadge: 'Nta murongo — ibibazo bibitswe kuri telefoni',
    searchPlaceholder: 'Ibishyimbo, amababi y’umuhondo, ibiryo by’inkoko…',
    filterAll: 'Byose',
    filterCrops: 'Ibihingwa',
    filterLivestock: 'Amatungo',
  },
  en: {
    pageTitle: 'Agricultural assistant',
    pageSubtitle: 'Practical guidance for your crops and livestock, in your language.',
    chatHeading: 'Ask the agricultural assistant (Gemini)',
    chatSubheading:
      'Simple advice on crops, livestock, soil suitability, yields, and work/rest balance.',
    placeholder: 'Ask your farming or livestock question in any language…',
    sendLabel: 'Ask',
    saveOfflineLabel: 'Save offline',
    sendingLabel: 'Sending…',
    thinkingLabel: 'Thinking…',
    offlineBadge: 'Offline — questions saved locally',
    searchPlaceholder: 'Beans, yellow leaves, poultry feed…',
    filterAll: 'All',
    filterCrops: 'Crops',
    filterLivestock: 'Livestock',
  },
};

const SUGGESTED_QUESTIONS: Partial<Record<BuiltinLanguageCode, string[]>> = {
  fr: [
    'Comment planter les haricots ?',
    'Pourquoi mes feuilles jaunissent-elles ?',
    'Quelle culture convient à ma parcelle ?',
    'Comment améliorer mon rendement ?',
    'Combien d’heures dois-je cultiver et me reposer ?',
  ],
  sw: [
    'Ninawezaje kupanda maharagwe vizuri?',
    'Kwa nini majani ya mimea yangu yanageuka manjano?',
    'Ni zao gani linafaa shamba langu?',
    'Je, ninawezaje kuongeza mavuno yangu?',
    'Nifanye kazi saa ngapi shambani na nipumzike saa ngapi?',
  ],
  ln: [
    'Ndenge nini ya kolona madesu malamu?',
    'Mpo na nini nkasa ya milona na ngai ezali kokoma mosaka?',
    'Bilanga nini ebongi na mabele na ngai?',
    'Ndenge nini ya kobakisa mbuma ya bilanga?',
  ],
  rw: [
    'Ni gute nahinga ibishyimbo neza?',
    'Kuki amababi y’ibihingwa byanjye ahinduka umuhondo?',
    'Ni ikihe gihingwa gikwiriye umurima wanjye?',
    'Nakora iki ngo nongere umusaruro?',
  ],
  en: [
    'How should I plant beans?',
    'Why are my plant leaves turning yellow?',
    'Which crop suits my plot best?',
    'How can I improve my yield?',
    'How many hours should I farm and rest each day?',
  ],
  tsh: [
    'Mmunyi mudibu bakuna nkunde bimpe?',
    'Bua tshinyi mabeji a mitshi yanyi adi akudimuka mukelenge?',
  ],
  kg: [
    'Inki mutindu ya kukuna madezo mbote?',
    'Sambu na nki makaya ya bimenina na mono ke kuma ya mukobo?',
  ],
  rn: [
    'Noshobora gute gutera ibiharage neza?',
    'Kuki amababi y’ibiterwa vyanje ahinduka umuhondo?',
  ],
};

export function getAssistantUiCopy(code: BuiltinLanguageCode): AssistantUiCopy {
  if (code === 'sw' || code === 'ln' || code === 'rw' || code === 'en') {
    return UI_COPY[code];
  }
  return UI_COPY.fr;
}

export function getSuggestedQuestions(code: BuiltinLanguageCode): string[] {
  return SUGGESTED_QUESTIONS[code] ?? SUGGESTED_QUESTIONS.fr ?? [];
}

export function resolveLanguageForApi(
  code: BuiltinLanguageCode,
  customLanguage: string,
): string {
  if (code === 'custom') {
    const trimmed = customLanguage.trim();
    return trimmed || 'auto';
  }
  return code;
}

export function getLanguageDisplayLabel(
  code: BuiltinLanguageCode,
  customLanguage: string,
): string {
  if (code === 'custom') {
    return customLanguage.trim() || 'Autre langue';
  }
  return ASSISTANT_LANGUAGES.find((l) => l.code === code)?.label ?? code;
}
