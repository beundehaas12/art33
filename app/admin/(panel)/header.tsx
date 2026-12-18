"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Images, Inbox, Files, LogOut, Tags } from "lucide-react";
import { Brush } from "@/app/components/marks";

const links = [
  { href: "/admin", label: "Works", icon: Images },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/pages", label: "Pages", icon: Files },
  { href: "/admin/pricing", label: "Rental pricing", icon: Tags },
];

export function AdminHeader({ signOut, setSiteClosed, closed = true, newEnquiries = 0, latestEnquiryId, logo = "/images/art33.webp", mark = "ART33" }: {
  signOut: () => Promise<void>;
  setSiteClosed: (formData: FormData) => Promise<void>;
  closed?: boolean;
  newEnquiries?: number;
  latestEnquiryId?: string | null;
  logo?: string;
  mark?: string;
}) {
  const path = usePathname();
  return (
    <header className="dashboard-header" lang="en">
      <div className="column">
        <div className="admin-banner">
          <div className="admin-brand">
            <Link href="/admin" className="brand">
              <img src={logo} alt={mark} width="550" height="220" />
            </Link>
            <span className="eyebrow">Admin</span>
          </div>
          <div className="header-actions">
            <form action={setSiteClosed} className="site-gate">
              <span>{closed ? "Work in progress" : "Open to visitors"}</span>
              <input type="hidden" name="closed" value={closed ? "0" : "1"} />
              <button className="pill" type="submit">{closed ? "Open the site" : "Close the site"}</button>
            </form>
            <Link href="/">View site <ArrowUpRight size={17} /></Link>
            <form action={signOut}>
              <button className="pill solid" aria-label="Sign out" type="submit"><LogOut size={16} /><span>Sign out</span></button>
            </form>
          </div>
        </div>
        <nav className="admin-tabs" aria-label="Admin">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === "/admin" ? path === href || path.startsWith("/admin/works") : path.startsWith(href);
            const count = href === "/admin/enquiries" ? newEnquiries : 0;
            const badge = <span className="enquiry-badge">{count > 99 ? "99+" : count}</span>;
            return (
              <div key={href}>
                <Link href={href} aria-current={active ? "page" : undefined}>
                  <Icon size={18} /><span>{label}{active && <Brush />}</span>
                </Link>
                {count > 0 && (latestEnquiryId ?
                  <Link href={`/admin/enquiries/${latestEnquiryId}`} aria-label={`${count} new enquiries. Open latest`}>{badge}</Link> : badge)}
              </div>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
