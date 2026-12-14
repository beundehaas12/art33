import type { Status } from "@/lib/collection";
import { useLanguage } from "./language";
import { Brush } from "./marks";

export function Availability({ status }: { status: Status }) {
  const { t } = useLanguage();
  return <span className={`work-status ${status}`}>{t[status]}<Brush /></span>;
}
