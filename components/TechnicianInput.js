"use client";

import { useState } from "react";

/** Technician name box with suggestions (datalist id="technicians") and the technician's phone / district underneath. */
export default function TechnicianInput({ id, name = "issue_by", technicians, defaultValue = "", required = false, onMatch }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const find = (text) => technicians.find((t) => t.name.toLowerCase() === text.trim().toLowerCase());
  const match = find(value);

  return (
    <>
      <input
        id={id}
        name={name}
        list="technicians"
        required={required}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          const m = find(e.target.value);
          if (m) onMatch?.(m);
        }}
        className="field"
        autoComplete="off"
      />
      {match && (match.phone || match.district) && (
        <p className="hint tech-info">{[match.phone, match.district].filter(Boolean).join(" · ")}</p>
      )}
    </>
  );
}

export function TechnicianOptions({ technicians }) {
  return (
    <datalist id="technicians">
      {technicians.map((t) => (
        <option key={t.name} value={t.name} label={[t.phone, t.district].filter(Boolean).join(" · ") || undefined} />
      ))}
    </datalist>
  );
}
