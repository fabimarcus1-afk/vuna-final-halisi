export type GroupementEntry = {
  id: string;
  name: string;
  villages: string[];
};

export type ProvinceEntry = {
  id: string;
  name: string;
  groupements: GroupementEntry[];
};

export type CountryEntry = {
  code: string;
  name: string;
  dialCode: string;
  provinces: ProvinceEntry[];
};

export const COUNTRIES: CountryEntry[] = [
  {
    code: 'CD',
    name: 'RD Congo',
    dialCode: '+243',
    provinces: [
      {
        id: 'sud-kivu',
        name: 'Sud-Kivu',
        groupements: [
          {
            id: 'kabare-miti',
            name: 'Kabare · Miti / Mudaka',
            villages: ['Miti', 'Mudaka', 'Kavumu', 'Bugorhe', 'Bushumba', 'Irhambi-Katana', 'Luhihi'],
          },
          {
            id: 'kabare-sud',
            name: 'Kabare · Cirunga / Mumosho',
            villages: ['Cirunga', 'Mumosho', 'Mudusa', 'Kagabi', 'Bushwira', 'Bugobe'],
          },
          {
            id: 'walungu-ngweshe',
            name: 'Walungu · Ngweshe / Nyangezi',
            villages: ['Walungu-Centre', 'Nyangezi', 'Kamanyola', 'Burhale', 'Mubumbano', 'Mulamba', 'Nduba'],
          },
          {
            id: 'walungu-kaziba',
            name: 'Walungu · Kaziba / Kaniola',
            villages: ['Kaziba', 'Kaniola', 'Nzibira', 'Lurhala', 'Ikoma', 'Irongo'],
          },
          {
            id: 'kalehe-buzi',
            name: 'Kalehe · Buzi / Mbinga',
            villages: ['Minova', 'Kalehe-Centre', 'Ihusi', 'Nyabibwe', 'Bunyakiri', 'Ziralo'],
          },
          {
            id: 'idjwi',
            name: 'Idjwi · Rubenga / Ntambuka',
            villages: ['Bugarula', 'Rubenga', 'Mugote', 'Mpene', 'Nyakalengwa', 'Kashofu'],
          },
          {
            id: 'uvira',
            name: 'Uvira · Bafuliiru / Bavira / Ruzizi',
            villages: ['Kavimvira', 'Sange', 'Kiliba', 'Luvungi', 'Lemera', 'Bwegera'],
          },
          {
            id: 'fizi',
            name: 'Fizi · Tanganyika / Mutambala',
            villages: ['Baraka', 'Fizi-Centre', 'Mboko', 'Lulimba', 'Minembwe'],
          },
          {
            id: 'mwenga',
            name: 'Mwenga · Basile / Wamuzimu',
            villages: ['Mwenga-Centre', 'Kamituga', 'Kasika', 'Kitutu', 'Luhwinja'],
          },
          {
            id: 'shabunda',
            name: 'Shabunda · Bakisi / Wakabango',
            villages: ['Shabunda-Centre', 'Lulingu', 'Matili', 'Kigulube'],
          },
        ],
      },
      {
        id: 'nord-kivu',
        name: 'Nord-Kivu',
        groupements: [
          {
            id: 'nyiragongo',
            name: 'Nyiragongo · Kibumba / Munigi',
            villages: ['Munigi', 'Kibumba', 'Buhumba', 'Kanyaruchinya'],
          },
          {
            id: 'masisi',
            name: 'Masisi · Bashali / Bahunde',
            villages: ['Sake', 'Masisi-Centre', 'Kitchanga', 'Mweso', 'Rubaya'],
          },
          {
            id: 'rutshuru',
            name: 'Rutshuru · Bwisha / Bwito',
            villages: ['Rutshuru-Centre', 'Kiwanja', 'Bunagana', 'Nyamilima'],
          },
          {
            id: 'beni-lubero',
            name: 'Beni / Lubero',
            villages: ['Oicha', 'Mangina', 'Lubero-Centre', 'Kayna', 'Kirumba'],
          },
        ],
      },
      {
        id: 'maniema',
        name: 'Maniema',
        groupements: [
          {
            id: 'kindu-kasongo',
            name: 'Kasongo / Kailo / Kabambare',
            villages: ['Kindu', 'Kasongo', 'Kailo', 'Kabambare', 'Punia'],
          },
        ],
      },
      {
        id: 'tanganyika',
        name: 'Tanganyika',
        groupements: [
          {
            id: 'kalemie-moba',
            name: 'Kalemie / Moba / Kongolo',
            villages: ['Kalemie', 'Moba', 'Kongolo', 'Manono', 'Nyunzu'],
          },
        ],
      },
      {
        id: 'haut-katanga',
        name: 'Haut-Katanga',
        groupements: [
          {
            id: 'kipushi-likasi',
            name: 'Kipushi / Kambove / Kasenga',
            villages: ['Lubumbashi', 'Kipushi', 'Likasi', 'Kasenga', 'Pweto'],
          },
        ],
      },
      {
        id: 'ituri',
        name: 'Ituri',
        groupements: [
          {
            id: 'irumu-djugu',
            name: 'Irumu / Djugu / Mahagi',
            villages: ['Bunia', 'Mahagi', 'Aru', 'Mambasa'],
          },
        ],
      },
      {
        id: 'kinshasa',
        name: 'Kinshasa',
        groupements: [
          {
            id: 'maluku-nsele',
            name: 'Maluku / Nsele / Mont-Ngafula',
            villages: ['Maluku', 'Kinkole', 'Menkao', 'Kimwenza'],
          },
        ],
      },
    ],
  },
  {
    code: 'RW',
    name: 'Rwanda',
    dialCode: '+250',
    provinces: [
      {
        id: 'rw-west',
        name: 'Province de l’Ouest',
        groupements: [
          {
            id: 'rusizi',
            name: 'Rusizi · Kamembe / Bugarama',
            villages: ['Kamembe', 'Bugarama', 'Nkombo', 'Gihundwe'],
          },
          {
            id: 'rubavu',
            name: 'Rubavu · Gisenyi / Nyamyumba',
            villages: ['Gisenyi', 'Nyamyumba', 'Mudende', 'Kanama'],
          },
        ],
      },
      {
        id: 'rw-south',
        name: 'Province du Sud',
        groupements: [
          {
            id: 'huye-nyanza',
            name: 'Huye / Nyanza / Nyamagabe',
            villages: ['Huye', 'Nyanza', 'Nyamagabe', 'Gisagara'],
          },
        ],
      },
      {
        id: 'rw-east',
        name: 'Province de l’Est',
        groupements: [
          {
            id: 'rwamagana-bugesera',
            name: 'Rwamagana / Bugesera / Kayonza',
            villages: ['Rwamagana', 'Nyamata', 'Kayonza', 'Ngoma'],
          },
        ],
      },
      {
        id: 'rw-north',
        name: 'Province du Nord',
        groupements: [
          {
            id: 'musanze-gicumbi',
            name: 'Musanze / Gicumbi',
            villages: ['Musanze', 'Kinigi', 'Byumba', 'Burera'],
          },
        ],
      },
    ],
  },
  {
    code: 'BI',
    name: 'Burundi',
    dialCode: '+257',
    provinces: [
      {
        id: 'bi-cibitoke',
        name: 'Cibitoke / Bujumbura',
        groupements: [
          {
            id: 'rugombo-buganda',
            name: 'Rugombo / Buganda / Mabayi',
            villages: ['Rugombo', 'Buganda', 'Mabayi', 'Gatumba', 'Isare'],
          },
        ],
      },
      {
        id: 'bi-gitega',
        name: 'Gitega / Ngozi',
        groupements: [
          {
            id: 'gitega-centre',
            name: 'Gitega / Makebuko / Ngozi',
            villages: ['Gitega', 'Makebuko', 'Ngozi', 'Kayanza'],
          },
        ],
      },
      {
        id: 'bi-rumonge',
        name: 'Rumonge / Makamba',
        groupements: [
          {
            id: 'rumonge-nyanza-lac',
            name: 'Rumonge / Nyanza-Lac',
            villages: ['Rumonge', 'Minago', 'Nyanza-Lac', 'Mabanda'],
          },
        ],
      },
    ],
  },
  {
    code: 'UG',
    name: 'Ouganda',
    dialCode: '+256',
    provinces: [
      {
        id: 'ug-west',
        name: 'Western Region',
        groupements: [
          {
            id: 'kisoro-kasese',
            name: 'Kisoro / Kabale / Kasese',
            villages: ['Kisoro', 'Bunagana', 'Kabale', 'Kasese'],
          },
        ],
      },
      {
        id: 'ug-central',
        name: 'Central Region',
        groupements: [
          {
            id: 'kampala-wakiso',
            name: 'Wakiso / Mukono / Masaka',
            villages: ['Entebbe', 'Mukono', 'Masaka'],
          },
        ],
      },
    ],
  },
  {
    code: 'TZ',
    name: 'Tanzanie',
    dialCode: '+255',
    provinces: [
      {
        id: 'tz-kigoma',
        name: 'Kigoma',
        groupements: [
          {
            id: 'kigoma-kasulu',
            name: 'Kigoma / Kasulu / Kibondo',
            villages: ['Kigoma', 'Ujiji', 'Kasulu', 'Kibondo'],
          },
        ],
      },
      {
        id: 'tz-kagera',
        name: 'Kagera',
        groupements: [
          {
            id: 'bukoba-karagwe',
            name: 'Bukoba / Karagwe / Ngara',
            villages: ['Bukoba', 'Karagwe', 'Ngara'],
          },
        ],
      },
    ],
  },
  {
    code: 'KE',
    name: 'Kenya',
    dialCode: '+254',
    provinces: [
      {
        id: 'ke-rift',
        name: 'Rift Valley / Nakuru',
        groupements: [
          {
            id: 'nakuru-eldoret',
            name: 'Nakuru / Uasin Gishu',
            villages: ['Nakuru', 'Naivasha', 'Eldoret'],
          },
        ],
      },
      {
        id: 'ke-west',
        name: 'Western / Kisumu',
        groupements: [
          {
            id: 'kisumu-kakamega',
            name: 'Kisumu / Kakamega',
            villages: ['Kisumu', 'Kakamega', 'Bungoma'],
          },
        ],
      },
    ],
  },
  {
    code: 'CG',
    name: 'République du Congo',
    dialCode: '+242',
    provinces: [
      {
        id: 'cg-brazzaville',
        name: 'Brazzaville / Pool',
        groupements: [
          {
            id: 'pool-kinkala',
            name: 'Kinkala / Boko / Mindouli',
            villages: ['Kinkala', 'Boko', 'Mindouli', 'Kintélé'],
          },
        ],
      },
      {
        id: 'cg-plateaux',
        name: 'Plateaux / Cuvette',
        groupements: [
          {
            id: 'djambala-owando',
            name: 'Djambala / Gamboma / Owando',
            villages: ['Djambala', 'Gamboma', 'Owando', 'Oyo'],
          },
        ],
      },
    ],
  },
  {
    code: 'ZM',
    name: 'Zambie',
    dialCode: '+260',
    provinces: [
      {
        id: 'zm-northern',
        name: 'Northern / Luapula',
        groupements: [
          {
            id: 'kasama-mansa',
            name: 'Kasama / Mbala / Mansa',
            villages: ['Kasama', 'Mbala', 'Mpulungu', 'Mansa'],
          },
        ],
      },
    ],
  },
  {
    code: 'CM',
    name: 'Cameroun',
    dialCode: '+237',
    provinces: [
      {
        id: 'cm-centre',
        name: 'Centre / Ouest',
        groupements: [
          {
            id: 'bafoussam-mfoundi',
            name: 'Bafoussam / Mbam / Lékié',
            villages: ['Bafoussam', 'Obala', 'Bafia', 'Dschang'],
          },
        ],
      },
    ],
  },
];

const COUNTRIES_BY_DIAL_LENGTH = [...COUNTRIES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length,
);

export function findCountryByCode(code: string): CountryEntry | undefined {
  return COUNTRIES.find((c) => c.code === code);
}

export function detectCountryByPhone(phone: string): CountryEntry | undefined {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  const normalized = cleaned.startsWith('00') ? `+${cleaned.slice(2)}` : cleaned;
  return COUNTRIES_BY_DIAL_LENGTH.find((c) => normalized.startsWith(c.dialCode));
}

export function applyCountryDialCode(currentPhone: string, dialCode: string): string {
  const trimmed = currentPhone.trim();
  if (!trimmed) return `${dialCode} `;
  const existing = detectCountryByPhone(trimmed);
  if (existing) {
    const digits = existing.dialCode.slice(1);
    const prefixPattern = new RegExp(`^\\s*(?:\\+|00)${digits}`);
    const rest = trimmed.replace(prefixPattern, '').trimStart();
    return rest ? `${dialCode} ${rest}` : `${dialCode} `;
  }
  return trimmed.startsWith('+') ? trimmed : `${dialCode} ${trimmed}`;
}

export function formatLocalityString(parts: {
  village: string;
  groupement: string;
  province: string;
  countryName: string;
}): string {
  const tokens = [parts.village, parts.groupement, parts.province, parts.countryName]
    .map((s) => s.trim())
    .filter(Boolean);
  return tokens.join(' · ').slice(0, 120);
}

export function parseLocalityString(
  raw: string,
  preferredCountryCode?: string,
): {
  countryCode: string;
  provinceId: string;
  groupementId: string;
  village: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      countryCode: preferredCountryCode ?? '',
      provinceId: '',
      groupementId: '',
      village: '',
    };
  }

  const matchedCountry =
    COUNTRIES.find((c) => trimmed.includes(c.name)) ??
    (preferredCountryCode ? findCountryByCode(preferredCountryCode) : undefined);

  if (!matchedCountry) {
    return {
      countryCode: '',
      provinceId: '',
      groupementId: '',
      village: trimmed,
    };
  }

  const matchedProvince = matchedCountry.provinces.find((p) => trimmed.includes(p.name));
  const matchedGroupement = matchedProvince?.groupements.find((g) => trimmed.includes(g.name));
  const matchedVillage = matchedGroupement?.villages.find(
    (v) => trimmed === v || trimmed.startsWith(`${v} · `),
  );

  return {
    countryCode: matchedCountry.code,
    provinceId: matchedProvince?.id ?? '',
    groupementId: matchedGroupement?.id ?? '',
    village: matchedVillage ?? '',
  };
}
