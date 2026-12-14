"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ImageOff, Plus, Search, X } from "lucide-react";
import { Brush, Star } from "@/app/components/marks";

type Entry = {
  href: string;
  title: string;
  subtitle: string;
  info: string;
  status: string;
  detail: string;
  photo?: string;
};

export function Directory({ section, entries }: { section: "Works" | "Enquiries"; entries: Entry[] }) {
  const works = section === "Works";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const statuses = works ? ["available", "rented", "sold", "draft"] : ["new", "contacted", "closed"];
  const matches = entries.filter(row =>
    (!filter || row.status === filter || (filter === "draft" && row.detail === "Draft")) &&
    [row.title, row.subtitle, row.info].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );
  const columns = works ? ["Artwork", "Artist", "Availability", "Visibility"] : ["Sender", "Artwork", "Inbox", "Received"];

  return (
    <main>
      <div className="admin-bar">
        <h1 className="display">{section}<Star /></h1>
        {works && <Link className="pill solid" href="/admin/works/new"><Plus size={19} />New work</Link>}
      </div>
      {!entries.length ? (
        <p className="no-records">{works ? "No works yet. Add your first painting to get started." : "No enquiries yet."}</p>
      ) : (
        <>
          <div className="directory-tools">
            <div className="admin-search">
              <Search size={18} />
              <input aria-label={`Search ${section.toLowerCase()}`} placeholder={works ? "Title or artist" : "Name, email or artwork"}
                value={query} onChange={(event) => setQuery(event.target.value)} />
              {query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={17} /></button>}
            </div>
            <select aria-label="Filter by status" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">All statuses</option>
              {statuses.map(id => <option key={id} value={id}>{id[0].toUpperCase() + id.slice(1)}</option>)}
            </select>
            <span role="status">{matches.length} of {entries.length}</span>
          </div>
          <div className={works ? "directory works-index" : "directory inbox-index"}>
            <div className="directory-row directory-head">{columns.map(text => <span key={text}>{text}</span>)}</div>
            {matches.map(row => (
              <Link key={row.href} href={row.href} className="directory-row">
                {works && (row.photo ? <img src={row.photo} alt="" /> : <span className="photo-missing"><ImageOff size={19} /></span>)}
                <div className="entry-name"><strong>{row.title}</strong>{row.subtitle && <span>{row.subtitle}</span>}</div>
                <span className="entry-info">{row.info}</span>
                <div className="entry-status"><span className={`work-status ${row.status}`}>{row.status}<Brush /></span></div>
                <span className="entry-detail">{row.detail}</span>
                <ArrowUpRight size={19} />
              </Link>
            ))}
          </div>
          {!matches.length && <div className="no-records">No matching {section.toLowerCase()}.
            <button type="button" onClick={() => { setQuery(""); setFilter(""); }}>Clear filters</button>
          </div>}
        </>
      )}
    </main>
  );
}
