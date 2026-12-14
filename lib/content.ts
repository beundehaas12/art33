import { cache } from "react";
import { applyCopy, type Copy } from "./copy";
import { copy } from "./i18n";
import { createPublicClient } from "./supabase";

export const getCopy = cache(async (): Promise<{ en: Copy; nl: Copy }> => {
  try {
    const supabase = createPublicClient();
    const [strings, questions] = await Promise.all([
      supabase.from("site_copy").select("key, locale, value"),
      supabase.from("faq").select("sort, question_nl, answer_nl, question_en, answer_en").order("sort"),
    ]);
    if (strings.error || questions.error || !strings.data || !questions.data) return copy;
    const english = questions.data.map((row) => [row.question_en, row.answer_en] as [string, string]);
    const dutch = questions.data.map((row) => [row.question_nl, row.answer_nl] as [string, string]);
    return {
      en: applyCopy(copy.en, strings.data.filter((row) => row.locale === "en"), english),
      nl: applyCopy(copy.nl, strings.data.filter((row) => row.locale === "nl"), dutch),
    };
  } catch {
    return copy;
  }
});
