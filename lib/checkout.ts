import type { Language } from "./i18n";

// Country names are localised for display. Store the code so the inbox can use English.
const countries = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ
BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ
DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU
ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ
LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ
NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA
RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ
TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW`.split(/\s+/);

const regionNames = {
  en: new Intl.DisplayNames("en", { type: "region" }),
  nl: new Intl.DisplayNames("nl", { type: "region" }),
};

function normalise(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
}

export function countryOptions(language: Language) {
  const collator = new Intl.Collator(language);
  const other = language === "nl" ? "en" : "nl";
  return countries.map(code => {
    const name = regionNames[language].of(code) || code;
    return { code, name, terms: [name, regionNames[other].of(code) || code].map(normalise) };
  })
    .sort((a, b) => collator.compare(a.name, b.name));
}

export function priorityCountries(selected: string) {
  return [...new Set([selected, "NL", "BE", "DE"])];
}

export function matchingCountries(options: ReturnType<typeof countryOptions>, search: string, selected: string) {
  const term = normalise(search);
  if (!term) {
    const first = priorityCountries(selected);
    return [...first.flatMap(code => options.filter(item => item.code === code)),
      ...options.filter(item => !first.includes(item.code))];
  }
  const code = term === "uk" ? "GB" : term === "usa" ? "US" : term.toUpperCase();
  const exact = options.filter(item => item.code === code);
  const rest = options.filter(item => item.code !== code && item.terms.some(name => name.includes(term)));
  const starts = (item: typeof options[number]) => item.terms.some(name => name.startsWith(term));
  return [...exact, ...rest.filter(starts), ...rest.filter(item => !starts(item))];
}

export type Address = { street: string; extra: string; postcode: string; city: string; country: string };
export type Delivery = { method: "pickup" } | { method: "shipping"; address: Address };

export const addressLimits = { street: 120, extra: 80, postcode: 20, city: 80 };

export type DeliveryColumns = {
  delivery_method: Delivery["method"] | null;
  address_street: string | null;
  address_extra: string | null;
  address_postcode: string | null;
  address_city: string | null;
  address_country: string | null;
};

const emptyDelivery: DeliveryColumns = {
  delivery_method: null,
  address_street: null,
  address_extra: null,
  address_postcode: null,
  address_city: null,
  address_country: null,
};

export function deliveryColumns(delivery: Delivery | null): DeliveryColumns {
  if (!delivery) return { ...emptyDelivery };
  if (delivery.method === "pickup") return { ...emptyDelivery, delivery_method: "pickup" };
  return {
    delivery_method: "shipping",
    address_street: delivery.address.street,
    address_extra: delivery.address.extra || null,
    address_postcode: delivery.address.postcode,
    address_city: delivery.address.city,
    address_country: delivery.address.country,
  };
}

export function deliveryFromRow(row: DeliveryColumns): Delivery | null {
  if (row.delivery_method === "pickup") return { method: "pickup" };
  if (row.delivery_method !== "shipping" || !row.address_street || !row.address_postcode ||
      !row.address_city || !row.address_country) return null;
  return {
    method: "shipping",
    address: {
      street: row.address_street,
      extra: row.address_extra ?? "",
      postcode: row.address_postcode,
      city: row.address_city,
      country: row.address_country,
    },
  };
}

export function parseDelivery(value: unknown): Delivery | null {
  if (!value || typeof value !== "object" || !("method" in value)) return null;
  if (value.method === "pickup") return { method: "pickup" };
  if (value.method !== "shipping" || !("address" in value) || !value.address || typeof value.address !== "object") return null;
  const raw = value.address as Record<string, unknown>;
  if (typeof raw.country !== "string" || !countries.includes(raw.country)) return null;
  const address: Address = { street: "", extra: "", postcode: "", city: "", country: raw.country };
  for (const key of Object.keys(addressLimits) as (keyof typeof addressLimits)[]) {
    const field = raw[key] ?? "";
    if (typeof field !== "string" || field.length > addressLimits[key] || /[\u0000-\u001f]/.test(field)) return null;
    address[key] = field.trim();
  }
  if (!address.street || !address.city || !address.postcode) return null;
  return { method: "shipping", address };
}

export function addressLines(address: Address, language: Language) {
  const { street, extra, postcode, city, country } = address;
  return [street, extra, postcode + " " + city, regionNames[language].of(country)].filter(Boolean).join("\n");
}
