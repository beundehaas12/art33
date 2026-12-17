"use client";

import { useRef, useState, useTransition } from "react";
import { deleteEnquiry, saveEnquiry } from "../../actions";
import { ArrowDown, ArrowUp, Bell, ChevronDown, CalendarDays, Images, ImageOff, Inbox as InboxIcon, Mail, Phone, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { Star } from "@/app/components/marks";
import { defaultFilters, enquiryTypes, filterEnquiries, typeLabels, type EnquiryType, type InboxFilters } from "@/lib/enquiries";

const icons = { all: InboxIcon, buy: ShoppingBag, rent: CalendarDays, contact: Mail, availability: Bell, similar: Images };
const segments = ["all", ...enquiryTypes] as const;
const statusOptions = (
  <>
    <option value="new">New</option>
    <option value="contacted">Contacted</option>
    <option value="closed">Closed</option>
  </>
);

function TypeBadge({ type }: { type: EnquiryType }) {
  const Icon = icons[type];
  return <span className="enquiry-type" data-type={type}><Icon size={15} aria-hidden="true" />{typeLabels[type]}</span>;
}

type Entry = {
  id: string;
  type: EnquiryType;
  status: string;
  name: string;
  email: string;
  artwork: string | null;
  artist: string | null;
  photo?: string;
  message: string;
  address?: string | null;
  language: string;
  phone: string | null;
  workStatus: string | null;
  note: string;
  facts: [string, string][];
  summary: string | null;
  received: string;
  date: string;
  time: string;
};

type Draft = Pick<Entry, "status" | "note">;

export function Inbox({ entries, initialOpen }: { entries: Entry[]; initialOpen?: string }) {
  const [filters, setFilters] = useState(defaultFilters);
  const [expanded, setExpanded] = useState<string | undefined>(initialOpen);
  // Keep unsaved edits when a row is collapsed or temporarily hidden by a filter.
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ id: string; error: boolean; message: string }>();

  function toggle(id: string, button: HTMLButtonElement) {
    setFeedback(undefined);
    if (expanded === id) {
      setExpanded(undefined);
      return;
    }
    setExpanded(id);
    // Closing a long panel above this row may move the new heading off screen.
    requestAnimationFrame(() => {
      const bounds = button.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > window.innerHeight - 100) {
        button.scrollIntoView({ block: "start" });
      }
    });
  }

  function update(next: Partial<InboxFilters>) {
    setFeedback(undefined);
    setFilters(current => ({ ...current, ...next }));
  }

  function submit(row: Entry, draft: Draft, remove = false) {
    if (remove && !window.confirm(`Delete the enquiry from ${row.name}? This cannot be undone.`)) return;
    const data = new FormData();
    data.set("id", row.id);
    data.set("inbox_status", draft.status);
    data.set("owner_note", draft.note);
    setFeedback(undefined);
    startTransition(async () => {
      try {
        const { error } = await (remove ? deleteEnquiry(data) : saveEnquiry(data));
        if (error) {
          setFeedback({ id: row.id, error: true, message: error });
          return;
        }
        // Commit the feedback and discard the draft alongside the refreshed rows.
        startTransition(() => {
          setDrafts(current => {
            const next = { ...current };
            delete next[row.id];
            return next;
          });
          if (remove) setExpanded(current => current === row.id ? undefined : current);
          setFeedback({ id: row.id, error: false, message: remove ? "Enquiry deleted" : "Changes saved" });
        });
      } catch {
        setFeedback({ id: row.id, error: true, message: "Couldn’t update this enquiry. Please try again." });
      }
    });
  }

  const search = useRef<HTMLInputElement>(null);
  const { type, query, status, oldestFirst } = filters;
  const { counts, matches } = filterEnquiries(entries, filters);
  const filtered = type !== "all" || !!status || !!query;
  const Direction = oldestFirst ? ArrowUp : ArrowDown;
  function clearFilters() {
    update({ ...defaultFilters, oldestFirst });
  }

  return (
    <main className="enquiries">
      <div className="admin-bar">
        <h1 className="display">Enquiries<Star /></h1>
        <div className="inbox-tools">
          <div className="admin-search">
            <Search size={18} aria-hidden="true" />
            <input ref={search} aria-label="Search enquiries" placeholder="Search people, art or messages"
              value={query} onChange={event => update({ query: event.target.value })} />
            {query && <button aria-label="Clear search" onClick={() => {
              update({ query: "" });
              search.current?.focus();
            }}><X size={17} /></button>}
          </div>
          <select aria-label="Filter by status" value={status} onChange={event => update({ status: event.target.value })}>
            <option value="">All statuses</option>
            {statusOptions}
          </select>
        </div>
      </div>
      <div className="inbox-segments" role="group" aria-label="Enquiry type">
        {segments.map(id => {
          const Icon = icons[id];
          return (
            <button type="button" key={id} aria-pressed={type === id} onClick={() => update({ type: id })}>
              <Icon size={17} aria-hidden="true" />
              <span>{typeLabels[id]}</span>
              <span className="segment-count">{counts[id]}</span>
            </button>
          );
        })}
      </div>
      <div className="inbox-results">
        <span role="status">{matches.length}{filtered && ` of ${entries.length}`} {entries.length === 1 ? "enquiry" : "enquiries"}</span>
        {filtered && <button onClick={clearFilters}>Clear filters</button>}
        <button className="inbox-sort" title={oldestFirst ? "Show newest first" : "Show oldest first"}
          onClick={() => update({ oldestFirst: !oldestFirst })}>
          <Direction size={16} aria-hidden="true" />{oldestFirst ? "Oldest first" : "Newest first"}
        </button>
      </div>
      {feedback && (expanded !== feedback.id || !matches.some(row => row.id === feedback.id)) &&
        <p role="status" className={feedback.error ? "error" : "saved"}>{feedback.message}</p>}
      {matches.length ? (
        <div className="inbox-list">
          <div className="inbox-line inbox-head eyebrow" aria-hidden="true">
            <span>Sender</span><span>Type</span><span>Request</span><span>Status</span><span>Received</span>
          </div>
          {matches.map(row => {
            const open = expanded === row.id;
            const draft = drafts[row.id] ?? row;
            const dirty = draft.status !== row.status || draft.note !== row.note;
            function edit(change: Partial<Draft>) {
              setFeedback(undefined);
              setDrafts(current => ({ ...current, [row.id]: { status: draft.status, note: draft.note, ...change } }));
            }
            return (
              <div id={`enquiry-${row.id}`} className="inbox-item" key={row.id}>
                <button className="inbox-line inbox-row" aria-expanded={open} aria-controls={`details-${row.id}`}
                  onClick={event => toggle(row.id, event.currentTarget)}>
                  <RowSummary row={row} dirty={dirty} />
                </button>
                <div id={`details-${row.id}`} hidden={!open}>
                  {open && <div className="inbox-panel">
                    <RequestDetails row={row} />
                    <form aria-busy={pending} onSubmit={event => { event.preventDefault(); submit(row, draft); }}>
                      <label>Status
                        <select disabled={pending} value={draft.status} onChange={event => edit({ status: event.target.value })}>
                          {statusOptions}
                        </select>
                      </label>
                      <label>Private note
                        <textarea disabled={pending} rows={3} value={draft.note} onChange={event => edit({ note: event.target.value })} />
                      </label>
                      <div className="inbox-actions">
                        <button className="delete" type="button" disabled={pending} onClick={() => submit(row, draft, true)}>
                          <Trash2 size={16} /> Delete
                        </button>
                        <button type="submit" className="pill solid" disabled={pending || !dirty}>Save changes</button>
                      </div>
                      <span role="status" className={feedback?.error ? "error" : "saved"}>
                        {feedback?.id === row.id && feedback.message}
                      </span>
                    </form>
                  </div>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="inbox-empty">
          <InboxIcon size={30} aria-hidden="true" />
          <h2>{!entries.length ? "No enquiries yet" : "No matching enquiries"}</h2>
          <p>{!entries.length ? "New messages from the gallery will appear here." :
            !query && !status ? "There are no requests in this category." : "Try another search or clear the filters."}</p>
          {filtered && <button className="pill solid" onClick={clearFilters}>Show all enquiries</button>}
        </div>
      )}
    </main>
  );
}

function RowSummary({ row, dirty }: { row: Entry; dirty: boolean }) {
  return (
    <>
      <span className="inbox-sender">
        <strong>{row.name}</strong>
        {dirty ? <span className="unsaved">Unsaved changes</span> : <span>{row.email}</span>}
      </span>
      <TypeBadge type={row.type} />
      <span className="inbox-request">
        {row.photo ? <img src={row.photo} alt="" width="50" height="50" loading="lazy" /> :
          <span className="request-mark">{row.artwork ? <ImageOff size={20} /> : <Mail size={21} />}</span>}
        <span className="request-text">
          <strong>{row.artwork || "General contact"}</strong>
          {row.summary && <span>{row.summary}</span>}
          {row.message && <span className="message-preview">{row.message}</span>}
        </span>
      </span>
      <span className="inbox-status" data-status={row.status}>{row.status}</span>
      <time dateTime={row.received}>{row.date}<span>{row.time}</span></time>
      <ChevronDown className="open-enquiry" size={19} aria-hidden="true" />
    </>
  );
}

function RequestDetails({ row }: { row: Entry }) {
  return (
    <section className="request-details" aria-label="Enquiry details">
      <div className="reply-links">
        <a href={`mailto:${row.email}`}><Mail size={17} />{row.email}</a>
        {row.phone && <a href={`tel:${row.phone}`}><Phone size={16} />{row.phone}</a>}
      </div>
      {row.message && <p>{row.message}</p>}
      <dl>
        <div><dt>Language</dt><dd>{row.language}</dd></div>
        {row.artist && <div><dt>Artist</dt><dd>{row.artist}</dd></div>}
        {row.workStatus && <div><dt>At time of enquiry</dt><dd>{row.workStatus}</dd></div>}
        {row.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  );
}
