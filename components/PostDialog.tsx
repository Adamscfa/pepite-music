"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { t, type Locale } from "@/lib/i18n";
import Icon from "./Icon";

// Fenêtre au centre de l'écran (en bas sur téléphone). Échap, la croix ou un clic à côté la ferment.
export default function PostDialog({
  title,
  locale,
  onClose,
  children,
}: {
  title: string;
  locale: Locale;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="post-dialog"
      aria-label={title}
      onClose={onClose}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <div className="post-dialog-in">
        <div className="post-dialog-head">
          <h2>{title}</h2>
          <button type="button" className="icon-round" aria-label={t(locale, "closeShareDialog")} onClick={() => dialog.current?.close()}>
            <Icon name="close" size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
