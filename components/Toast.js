"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Icon from "./Icon";

/** Shows "?ok=..." (green) or "?err=..." (red) once, then removes it from the address so a refresh does not repeat it. */
export default function Toast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ok = params.get("ok");
  const err = params.get("err");
  const [shown, setShown] = useState(null);

  useEffect(() => {
    if (!ok && !err) return;
    setShown(err ? { text: err, error: true } : { text: ok, error: false });
    const rest = new URLSearchParams(params.toString());
    rest.delete("ok");
    rest.delete("err");
    const qs = rest.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [ok, err]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), shown.error ? 6500 : 4200);
    return () => clearTimeout(t);
  }, [shown]);

  if (!shown) return null;
  return (
    <div className={`toast${shown.error ? " err" : ""}`} role={shown.error ? "alert" : "status"}>
      <Icon name={shown.error ? "alert" : "check"} />
      <span>{shown.text}</span>
      <button type="button" className="toast-x" onClick={() => setShown(null)} aria-label="Dismiss">
        <Icon name="x" />
      </button>
    </div>
  );
}
