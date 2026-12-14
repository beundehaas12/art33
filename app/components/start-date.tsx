"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { todayInAmsterdam } from "@/lib/rental";
import { Dialog } from "./dialog";
import { useLanguage } from "./language";
import { Brush } from "./marks";

// Keep calendar days independent of the visitor's time zone.
const dateKey = (date: Date) => date.toISOString().slice(0, 10);
const mondayIndex = (date: Date) => (date.getUTCDay() + 6) % 7;
const dateLabel = (language: string, value: string) =>
  new Intl.DateTimeFormat(language === "nl" ? "nl-NL" : "en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value));

function Calendar({ selected, choose, close }: {
  selected: string;
  choose: (value: string) => void;
  close: () => void;
}) {
  const { t, language } = useLanguage();
  const today = todayInAmsterdam();
  const [cursor, setCursor] = useState(selected >= today ? selected : today);
  const focusDay = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(true);
  const current = new Date(cursor);
  const year = current.getUTCFullYear();
  const month = current.getUTCMonth();
  const day = current.getUTCDate();
  const dayOfMonth = (n: number, offset = 0) => new Date(Date.UTC(year, month + offset, n));
  const first = dayOfMonth(1);
  const count = dayOfMonth(0, 1).getUTCDate();
  const monthLabel = new Intl.DateTimeFormat(language === "nl" ? "nl-NL" : "en-GB", {
    timeZone: "UTC", month: "long", year: "numeric",
  }).format(first);
  const week = language === "nl" ? ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"] : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

  useEffect(() => {
    if (moveFocus.current) focusDay.current?.focus({ preventScroll: true });
  }, [cursor]);

  function changeMonth(offset: number) {
    const lastDay = dayOfMonth(0, offset + 1).getUTCDate();
    return dayOfMonth(Math.min(lastDay, day), offset);
  }

  function move(date: Date, focus = false) {
    const next = dateKey(date);
    const value = next < today ? today : next;
    if (value === cursor) return;
    moveFocus.current = focus;
    setCursor(value);
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const directions: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -mondayIndex(current), End: 6 - mondayIndex(current),
    };
    if (event.key === "PageUp" || event.key === "PageDown") {
      move(changeMonth(event.key === "PageUp" ? -1 : 1), true);
    } else if (Object.hasOwn(directions, event.key)) {
      move(dayOfMonth(day + directions[event.key]), true);
    } else return;
    event.preventDefault();
  }

  return (
    <Dialog className="calendar" label={t.startDate} onClose={close}>
      <div className="calendar-body">
        <p>{t.startDate}</p>
        <div className="calendar-heading">
          <h3 className="display" aria-live="polite">{monthLabel}<Brush /></h3>
          <button type="button" aria-label={t.previousMonth} disabled={dateKey(first) <= today}
            onClick={() => move(changeMonth(-1))}><ChevronLeft size={20} /></button>
          <button type="button" aria-label={t.nextMonth}
            onClick={() => move(changeMonth(1))}><ChevronRight size={20} /></button>
        </div>
        <div className="calendar-grid" role="group" aria-label={monthLabel} onKeyDown={navigate}>
          {week.map((name) => <span key={name} aria-hidden="true">{name}</span>)}
          {Array.from({ length: count }, (_, index) => {
            const value = dateKey(dayOfMonth(index + 1));
            const active = cursor === value;
            return (
              <button key={value} type="button" ref={active ? focusDay : null}
                style={index === 0 ? { gridColumnStart: mondayIndex(first) + 1 } : undefined}
                disabled={value < today} tabIndex={active ? 0 : -1}
                aria-label={dateLabel(language, value)} aria-pressed={value === selected}
                aria-current={value === today ? "date" : undefined} onClick={() => choose(value)}>
                {index + 1}
              </button>
            );
          })}
        </div>
        <div className="calendar-actions">
          <button type="button" disabled={!selected} onClick={() => choose("")}>{t.clearDate}</button>
          <button type="button" onClick={() => choose(today)}>{t.today}</button>
        </div>
      </div>
    </Dialog>
  );
}

export function StartDateField() {
  const { t, language } = useLanguage();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="date-field">
      <label id={id} htmlFor={id + "-trigger"}>{t.startDate} <span>({t.optional})</span></label>
      <input type="hidden" name="startDate" value={value} />
      <button id={id + "-trigger"} type="button" className="date-trigger" aria-haspopup="dialog"
        aria-labelledby={id + " " + id + "-value"} aria-expanded={open} onClick={() => setOpen(true)}>
        <CalendarDays size={18} />
        <span id={id + "-value"} className={value ? "" : "placeholder"}>{value ? dateLabel(language, value) : t.chooseDate}</span>
        <ChevronDown size={16} />
      </button>
      {open && <Calendar selected={value} close={() => setOpen(false)} choose={(next) => {
        setValue(next);
        setOpen(false);
      }} />}
    </div>
  );
}
