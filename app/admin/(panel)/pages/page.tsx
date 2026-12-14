import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Star } from "@/app/components/marks";
import { createSessionClient } from "@/lib/supabase";
import { copyPages } from "@/lib/copy";
import { documentSlugs } from "@/lib/site";

const labels = { privacy: "Privacy policy", cookies: "Cookies", terms: "Terms" };

export default async function PagesPage() {
  const session = await createSessionClient();
  const { data, error } = await session.from("documents").select("slug, locale, published");
  const published = new Set((data ?? []).filter((row) => row.published).map((row) => `${row.slug}:${row.locale}`));
  return (
    <main>
      <h1 className="display">Pages<Star /></h1>
      <div className="page-groups">
        <section>
          <h2>Gallery &amp; navigation</h2>
          <p>Saving a change updates both languages on the site immediately.</p>
          {copyPages.map(page => (
            <Link key={page.slug} href={`/admin/pages/${page.slug}`}>
              {page.label}<small>Live</small><ArrowUpRight size={18} />
            </Link>
          ))}
        </section>
        <section>
          <h2>Legal pages</h2>
          <p>Pages appear in the footer once both languages are published.</p>
          {error ? <p className="error" role="alert">Couldn’t load legal pages. Refresh to try again.</p> : documentSlugs.map(slug => (
            <Link key={slug} href={`/admin/pages/${slug}`}>
              {labels[slug]}<small>{published.has(`${slug}:nl`) && published.has(`${slug}:en`) ? "Published" : "Draft"}</small>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
