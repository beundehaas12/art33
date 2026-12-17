import type { Language } from "./i18n";

// Shipping is limited to the Netherlands. Store the code so the inbox can use English.
export const shippingCountry = "NL";

const regionNames = {
  en: new Intl.DisplayNames("en", { type: "region" }),
  nl: new Intl.DisplayNames("nl", { type: "region" }),
};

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
  if (raw.country !== shippingCountry) return null;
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
