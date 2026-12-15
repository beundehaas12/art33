import { copy, type Language } from "./i18n";
import {
  applyCopy as merge,
  copyPage as findPage,
  copyPages as pages,
  defaultText,
  paragraphs as split,
} from "./copy-text.mjs";

type Raw = typeof copy.en;
export type Copy = {
  [K in keyof Raw]: Raw[K] extends string ? string : Raw[K];
};

export type CopyField = { key: string; label: string; long?: boolean; image?: boolean };
export type CopyPage = { slug: string; label: string; kind: "copy" | "faq"; fields: CopyField[] };

export const copyPages = pages as CopyPage[];
export const paragraphs = split as (value: string) => string[];

export function copyPage(slug: string) {
  return findPage(slug) as CopyPage | undefined;
}

export function defaultValue(language: Language, key: string) {
  return defaultText(copy[language], key) as string;
}

export function applyCopy(base: Copy, rows: { key: string; value: string }[], questions: string[][] | null): Copy {
  return merge(base, rows, questions) as Copy;
}
