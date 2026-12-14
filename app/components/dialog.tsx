"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useLanguage } from "./language";
import { X } from "lucide-react";

type Props = {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
};

export function Dialog({ label, onClose, className = "", children }: Props) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <dialog
      className={className} ref={ref} aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="dialog-content">
        <button type="button" className="circle close" aria-label={t.close} onClick={onClose}><X size={21} /></button>
        {children}
      </div>
    </dialog>
  );
}
