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
  authorId,
  me,
  meId,
}: {
  id: string;
  reviewId: number;
  authorId: string;
  me: Author | null;
  meId: string | null;
}) {
  const disclosure = useContext(CommentsDisclosureContext);
  if (!disclosure) throw new Error("ReviewCommentsPanel must be inside ReviewCommentsDisclosure");
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (disclosure.open && !element.open) element.showModal();
    else if (!disclosure.open && element.open) element.close();
  }, [disclosure.open]);

  useEffect(() => {
    if (!disclosure.open || comments) return;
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
  }, [comments, disclosure.open, locale, reviewId]);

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
        <h2>{t(locale, "commentsSheetTitle")}</h2>
        <button
          type="button"
          className="comments-sheet-close"
          aria-label={t(locale, "closeShareDialog")}
          onClick={() => disclosure.setOpen(false)}
        >
          <Icon name="close" size={20} />
        </button>
      </div>
      {error ? (
        <p className="comments-sheet-message" role="alert">{error}</p>
      ) : comments ? (
        <CommentThread
          reviewId={reviewId}
          authorId={authorId}
          comments={comments}
          me={me}
          meId={meId}
          sheet
          onCommentAdded={() => setComments(null)}
        />
      ) : (
        <p className="comments-sheet-message" role="status">{t(locale, "loadingComments")}</p>
      )}
    </dialog>
  );
}
