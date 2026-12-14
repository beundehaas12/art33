import { cookies } from "next/headers";
import { languageCookie, resolveLanguage, type Language } from "./i18n";

export async function getLanguage(): Promise<Language> {
  const jar = await cookies();
  return resolveLanguage(jar.get(languageCookie)?.value);
}
