"use client";

import { useLocale } from "@/components/LocaleProvider";
import type { Author, Comment } from "@/lib/data";
import { t } from "@/lib/i18n";
import { loadReviewComments } from "@/app/social-actions";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import CommentThread from "./CommentThread";
import Icon from "./Icon";

const CommentsDisclosureContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
} | null>(null);

export function ReviewCommentsDisclosure({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <CommentsDisclosureContext.Provider value={{ open, setOpen }}>
      {children}
    </CommentsDisclosureContext.Provider>
  );
}

export function ReviewCommentsToggle({
  count,
  label,
  panelId,
}: {
  count: number;
  label: string;
  panelId: string;
}) {
  const disclosure = useContext(CommentsDisclosureContext);
  if (!disclosure) throw new Error("ReviewCommentsToggle must be inside ReviewCommentsDisclosure");

  return (
    <button
      type="button"
      className="action"
      aria-label={label}
      title={label}
      aria-expanded={disclosure.open}
      aria-controls={panelId}
      onClick={() => disclosure.setOpen(!disclosure.open)}
    >
      <Icon name="comment" size={22} />
      <span className="action-count">{count}</span>
    </button>
  );
}

export function ReviewCommentsPanel({
  id,
  reviewId,
  count,
  authorId,
  me,
  meId,
  closed = false,
}: {
  id: string;
  reviewId: number;
  count: number;
  authorId: string;
  me: Author | null;
  meId: string | null;
  closed?: boolean;
}) {
  const disclosure = useContext(CommentsDisclosureContext);
  if (!disclosure) throw new Error("ReviewCommentsPanel must be inside ReviewCommentsDisclosure");
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [error, setError] = useState("");
  // Change après un ajout ou une suppression : la liste est relue sans disparaître de l'écran.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (disclosure.open && !element.open) element.showModal();
    else if (!disclosure.open && element.open) element.close();
  }, [disclosure.open]);

  useEffect(() => {
    if (!disclosure.open) return;
    const element = dialog.current;
    const viewport = window.visualViewport;
    if (!element || !viewport) return;

    const updateViewport = () => {
      element.style.setProperty("--comments-visual-height", `${viewport.height}px`);
      element.style.setProperty("--comments-visual-top", `${viewport.offsetTop}px`);
      element.style.setProperty("--comments-sheet-height", `${Math.min(viewport.height * 0.78, 760)}px`);
    };
    updateViewport();
    viewport.addEventListener("resize", updateViewport);
    viewport.addEventListener("scroll", updateViewport);
    return () => {
      viewport.removeEventListener("resize", updateViewport);
      viewport.removeEventListener("scroll", updateViewport);
    };
  }, [disclosure.open]);

  useEffect(() => {
    if (!disclosure.open) return;
    let active = true;
    loadReviewComments(reviewId).then((result) => {
      if (!active) return;
      if (result.error) setError(result.error);
      else {
        setComments(result.comments);
        setError("");
      }
    }).catch((loadError: unknown) => {
      console.error("Chargement des commentaires impossible :", loadError);
      if (active) setError(t(locale, "commentFailed"));
    });
    return () => {
      active = false;
    };
  }, [disclosure.open, locale, reviewId, version]);

  return (
    <dialog
      ref={dialog}
      id={id}
      className="comments-sheet"
      aria-label={t(locale, "commentsSheetTitle")}
      onCancel={(event) => {
        event.preventDefault();
        disclosure.setOpen(false);
      }}
      onClose={() => {
        disclosure.setOpen(false);
        setComments(null);
        setError("");
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) disclosure.setOpen(false);
      }}
    >
      <div className="comments-sheet-handle" aria-hidden="true" />
      <div className="comments-sheet-heading">
        <h2>{t(locale, "commentsHeading").replace("{count}", String(comments?.length ?? count))}</h2>
        <button
          type="button"
          className="comments-sheet-close"
          aria-label={t(locale, "closeShareDialog")}
          onClick={() => disclosure.setOpen(false)}
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      <CommentThread
        reviewId={reviewId}
        authorId={authorId}
        comments={comments ?? []}
        me={me}
        meId={meId}
        closed={closed}
        sheet
        loading={!comments && !error}
        loadError={error || undefined}
        onChanged={() => setVersion((n) => n + 1)}
      />
    </dialog>
  );
}
