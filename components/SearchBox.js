"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Icon from "./Icon";

/**
 * Live search: the list filters as you type or paste (no Enter needed).
 * It waits a moment after the last keystroke, then updates ?q= in the address bar.
 * Other filters (month, sort…) are kept, and the page number goes back to 1.
 * Enter still works, and the form still submits normally if JavaScript is off.
 */
export default function SearchBox({ q = "", hidden = {}, clearHref }) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams();
  const [value, setValue] = useState(q);
  const [pending, startTransition] = useTransition();
  const timer = useRef(null);
  const lastSent = useRef(q);

  // keep the box in step when the URL changes from somewhere else (e.g. a Clear link, back button)
  useEffect(() => {
    if (q !== lastSent.current) {
      lastSent.current = q;
      setValue(q);
    }
  }, [q]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function go(text) {
    const next = text.trim();
    if (next === lastSent.current) return;
    lastSent.current = next;
    const params = new URLSearchParams(current.toString());
    for (const [k, v] of Object.entries(hidden)) if (v && !params.has(k)) params.set(k, v);
    params.delete("page");
    if (next) params.set("q", next);
    else params.delete("q");
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  function onChange(e) {
    const text = e.target.value;
    setValue(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go(text), 250);
  }

  function clear() {
    clearTimeout(timer.current);
    setValue("");
    go("");
  }

  return (
    <form
      method="get"
      role="search"
      className={`search${pending ? " is-pending" : ""}`}
      onSubmit={(e) => {
        e.preventDefault(); // Enter: search right away
        clearTimeout(timer.current);
        go(value);
      }}
    >
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <Icon name="search" />
      <input
        type="search"
        name="q"
        value={value}
        onChange={onChange}
        placeholder="Search device ID, model, technician…"
        aria-label="Search devices"
        enterKeyHint="search"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      {value && clearHref && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={clear}>
          Clear
        </button>
      )}
    </form>
  );
}
