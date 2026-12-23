"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { blockMember, deleteConversation, muteConversation, type FormState } from "@/app/social-actions";
import Icon from "@/components/Icon";
import { useLocale } from "@/components/LocaleProvider";
import PostDialog from "@/components/PostDialog";
import type { Author } from "@/lib/data";

// Menu « ••• » d'une conversation : profil, notifications, bloquer, supprimer (pour soi ou pour les deux).
export default function ConversationMenu({
  friend,
  muted,
  open,
}: {
  friend: Author & { id: string };
  muted: boolean;
  // Cette conversation est affichée en ce moment.
  open: boolean;
}) {
  const locale = useLocale();
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const [panel, setPanel] = useState<"block" | "delete" | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const name = friend.display_name;

  // Le petit message en bas de l'écran disparaît tout seul.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const show = (next: "block" | "delete") => {
    menu.current?.removeAttribute("open");
    setError("");
    setPanel(next);
  };

  const mute = () => {
    menu.current?.removeAttribute("open");
    startTransition(async () => {
      const result = await muteConversation(friend.id, !muted);
      setMessage(result.error ?? (muted ? `Notifications de ${name} réactivées.` : `Notifications de ${name} coupées.`));
    });
  };

  // Bloquer ou supprimer : la fenêtre reste ouverte si ça échoue.
  const run = (action: () => Promise<FormState>) =>
    startTransition(async () => {
      const result = await action();
      if (result.error) return setError(result.error);
      setPanel(null);
      if (open) router.push("/messages");
    });

  return (
    <>
      <details className="report post-menu conv-menu" ref={menu}>
        <summary className="icon-round" aria-label={`Options de la conversation avec ${name}`} title="Options">
          <Icon name="dots" size={20} />
        </summary>
        <div className="report-box post-menu-box">
          <Link href={`/profil/${friend.username}`}>
            <Icon name="user" size={19} /> Voir le profil
          </Link>
          <button type="button" disabled={pending} onClick={mute}>
            <Icon name={muted ? "bell" : "bellOff"} size={19} /> {muted ? "Réactiver les notifications" : "Couper les notifications"}
          </button>
          <button type="button" onClick={() => show("block")}>
            <Icon name="shield" size={19} /> Bloquer
          </button>
          <button type="button" className="danger" onClick={() => show("delete")}>
            <Icon name="trash" size={19} /> Supprimer
          </button>
        </div>
      </details>

      {panel === "delete" && (
        <PostDialog title={`Supprimer la conversation avec ${name} ?`} locale={locale} onClose={() => setPanel(null)}>
          <p>
            « Seulement pour moi » : {name} garde les messages. « Pour nous deux » : ils sont effacés chez vous deux, sans
            retour possible.
          </p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="conv-choices">
            <button type="button" className="btn gold" disabled={pending} onClick={() => run(() => deleteConversation(friend.id, "me"))}>
              Seulement pour moi
            </button>
            <button type="button" className="btn danger-btn" disabled={pending} onClick={() => run(() => deleteConversation(friend.id, "both"))}>
              Pour nous deux
            </button>
            <button type="button" className="btn ghost" onClick={() => setPanel(null)}>
              Annuler
            </button>
          </div>
        </PostDialog>
      )}

      {panel === "block" && (
        <PostDialog title={`Bloquer ${name} ?`} locale={locale} onClose={() => setPanel(null)}>
          <p>
            Vous ne serez plus abonnés l&apos;un à l&apos;autre et vous ne pourrez plus vous écrire. Tu pourras débloquer {name}{" "}
            dans Paramètres.
          </p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="post-dialog-actions">
            <button type="button" className="btn ghost" onClick={() => setPanel(null)}>
              Annuler
            </button>
            <button type="button" className="btn danger-btn" disabled={pending} onClick={() => run(() => blockMember(friend.id))}>
              Bloquer
            </button>
          </div>
        </PostDialog>
      )}

      {message && (
        <p className="post-toast" role="status">
          {message}
        </p>
      )}
    </>
  );
}
