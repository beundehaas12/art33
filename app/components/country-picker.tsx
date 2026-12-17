"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Globe2, Search } from "lucide-react";
import { countryOptions, matchingCountries, priorityCountries } from "@/lib/checkout";
import { useLanguage } from "./language";
import { useDropdown } from "./use-dropdown";

export function CountryPicker({ value, change }: { value: string; change: (code: string) => void }) {
  const { t, language } = useLanguage();
  const { open, toggle, dismiss, trigger, container } = useDropdown();
  const options = useMemo(() => countryOptions(language), [language]);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const results = matchingCountries(options, query, value);
  const divider = query.trim() ? -1 : priorityCountries(value).length;
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const current = options.find(item => item.code === value);

  useEffect(() => {
    if (open) panel.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  function select(code: string) {
    change(code);
    dismiss();
  }

  function show() {
    setQuery("");
    setIndex(0);
    toggle();
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (results[index]) select(results[index].code);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      const next = (index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      setIndex(next);
      document.getElementById(id + results[next].code)?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <div className="country-picker full" ref={container}>
      <label id={id + "-label"} htmlFor={id}>{t.addressCountry}</label>
      <select hidden name="country" autoComplete="shipping country" value={value}
        onChange={event => change(event.target.value)}>
        {options.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
      <button id={id} type="button" ref={trigger} className="country-trigger"
        aria-labelledby={id + "-label " + id + "-value"} aria-expanded={open}
        aria-controls={open ? id + "-panel" : undefined} onClick={show}
        onKeyDown={e => { if (e.key === "ArrowDown" && !open) { e.preventDefault(); show(); } }}>
        <Globe2 size={19} aria-hidden="true" />
        <span id={id + "-value"}>{current?.name}</span>
        <small aria-hidden="true">{value}</small>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && <div className="country-panel" id={id + "-panel"} ref={panel}>
        <div className="country-search">
          <Search size={18} aria-hidden="true" />
          <input autoFocus role="combobox" aria-label={t.findCountry} placeholder={t.findCountry}
            autoComplete="off" autoCorrect="off" spellCheck={false} aria-autocomplete="list"
            aria-expanded="true" aria-controls={id + "-list"}
            aria-activedescendant={results[index] ? id + results[index].code : undefined}
            value={query} onKeyDown={navigate}
            onChange={e => {
              setQuery(e.target.value);
              setIndex(0);
              panel.current?.querySelector('[role=listbox]')?.scrollTo(0, 0);
            }} />
        </div>
        <div role="listbox" id={id + "-list"} aria-label={t.addressCountry}>
          {results.map((item, i) => (
            <div key={item.code} role="option" id={id + item.code} aria-selected={value === item.code}
              data-active={index === i} data-divider={i === divider}
              onMouseDown={event => event.preventDefault()} onClick={() => select(item.code)}>
              <span>{item.name}</span>
              {value === item.code && <Check size={17} aria-hidden="true" />}
              <small aria-hidden="true">{item.code}</small>
            </div>
          ))}
        </div>
        {!results.length && <p role="status">{t.countryMissing}</p>}
      </div>}
    </div>
  );
}
