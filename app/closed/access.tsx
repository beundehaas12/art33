"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, LockKeyhole } from "lucide-react";
import { signIn } from "../admin/actions";
import { Dialog } from "../components/dialog";
import { useLanguage } from "../components/language";

function Submit() {
  const { pending } = useFormStatus();
  const { t } = useLanguage();
  return (
    <button className="pill solid" type="submit" disabled={pending} aria-busy={pending}>
      {t.signIn} {pending ? <LoaderCircle className="spin" size={19} /> : <ArrowRight size={19} />}
    </button>
  );
}

export function Access({ failed }: { failed: boolean }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [open, setOpen] = useState(failed);

  return (
    <>
      <button className="opening-access" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <LockKeyhole size={16} aria-hidden="true" /> {t.signIn}
      </button>
      {open && (
        <Dialog label={t.signIn} className="opening-dialog" onClose={() => {
          setOpen(false);
          if (failed) router.replace("/closed", { scroll: false });
        }}>
          <form action={signIn} className="dialog-body">
            <input type="hidden" name="next" value="/" />
            <h2 className="display">{t.signIn}</h2>
            {failed && <p role="alert">{t.signInError}</p>}
            <label>{t.email}<input name="email" type="email" autoComplete="username" required /></label>
            <label>{t.password}<input name="password" type="password" autoComplete="current-password" required /></label>
            <Submit />
          </form>
        </Dialog>
      )}
    </>
  );
}
