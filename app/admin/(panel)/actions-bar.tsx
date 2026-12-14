"use client";

import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";

export function SaveBar({ pending, children, error }: { pending: boolean; children?: ReactNode; error?: string }) {
  return (
    <div className="save-bar">
      {children}
      {error && <span className="error" role="alert">{error}</span>}
      <button className="pill solid" disabled={pending} type="submit">{pending ? "Saving…" : "Save changes"}</button>
    </div>
  );
}

export function DeleteButton({ subject, action }: { subject: string; action: (data: FormData) => Promise<void> }) {
  return (
    <button className="delete" formAction={action} formNoValidate type="submit" onClick={event => {
      if (!window.confirm(`Delete this ${subject}? This cannot be undone.`)) event.preventDefault();
    }}><Trash2 size={16} /> Delete {subject}</button>
  );
}
