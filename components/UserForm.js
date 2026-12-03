"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createUser } from "@/app/user-actions";
import Icon from "./Icon";

// Easy to read out loud: no 0/O or 1/l/I.
const CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
function makePassword(len = 10) {
  const bytes = crypto.getRandomValues(new Uint32Array(len));
  return Array.from(bytes, (n) => CHARS[n % CHARS.length]).join("");
}

export default function UserForm() {
  const [state, action, pending] = useActionState(createUser, {});
  const formRef = useRef(null);
  const [password, setPassword] = useState("");
  const v = state.values ?? {};

  // after a successful create, empty the form for the next user
  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setPassword("");
    }
  }, [state.ok, state.rev]);

  return (
    <form ref={formRef} action={action} className="panel form user-form">
      <section className="fsec">
        <h2>Add a user</h2>

        {state.error && (
          <p role="alert" className="alert">
            <Icon name="alert" />
            <span>{state.error}</span>
          </p>
        )}
        {state.ok && (
          <p role="status" className="note-ok">
            <Icon name="check" />
            <span>{state.ok}</span>
          </p>
        )}

        <div className="fgrid">
          <div>
            <label className="lab" htmlFor="u-name">Full name (optional)</label>
            <input id="u-name" name="name" defaultValue={v.name ?? ""} className="field" autoComplete="off" maxLength={60} />
          </div>
          <div>
            <label className="lab" htmlFor="u-username">Username *</label>
            <input id="u-username" name="username" required defaultValue={v.username ?? ""} className="field" autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={3} maxLength={40} placeholder="e.g. rahim" />
          </div>
          <div>
            <label className="lab" htmlFor="u-pass">Password *</label>
            <div className="pw-row">
              <input id="u-pass" name="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="field mono" autoComplete="off" minLength={6} placeholder="At least 6 characters" />
              <button type="button" className="btn btn-ghost" onClick={() => setPassword(makePassword())}>
                <Icon name="key" /> Generate
              </button>
            </div>
          </div>
          <div>
            <label className="lab" htmlFor="u-role">Role</label>
            <select id="u-role" name="role" defaultValue={v.role ?? "user"} className="field">
              <option value="user">User: everything except delete</option>
              <option value="admin">Admin: full access</option>
            </select>
          </div>
        </div>
      </section>
      <div className="form-actions">
        <button type="submit" disabled={pending} className="btn">
          <Icon name="plus" /> {pending ? "Creating…" : "Create user"}
        </button>
      </div>
    </form>
  );
}
