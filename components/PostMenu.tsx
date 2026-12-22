"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import {
  deleteReviewFromCard,
  getAccountInfo,
  hideReview,
  reportReview,
  setCommentsOff,
  unfollowAuthor,
  updateReviewFromCard,
  type AccountInfo,
} from "@/app/social-actions";
import type { Author } from "@/lib/data";
import { t, type Locale } from "@/lib/i18n";
import Avatar from "./Avatar";
import Icon from "./Icon";

type Panel = "report" | "about" | "edit" | "delete" | null;

const REASONS = [
  ["mechant", "reportReasonMean"],
  ["spam", "reportReasonSpam"],
  ["hors-sujet", "reportReasonOffTopic"],
  ["autre", "reportReasonOther"],
] as const;

export type MenuReview = {
  id: number;
  user_id: string;
  title: string;
  rating: number;
  heart: boolean;
  body: string;
  commentsOff: boolean;
  following: boolean;
  profile: Author;
};

// Menu « ⋯ » d'une publication. Le propriétaire peut modifier, fermer les commentaires et
// supprimer ; les autres peuvent signaler, ne plus suivre, masquer, copier le lien…
export default function PostMenu({ review, meId, locale }: { review: MenuReview; meId: string | null; locale: Locale }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const path = `/avis/${review.id}`;
  const onPage = usePathname() === path;
  const name = review.profile.display_name;

  // Le petit message en bas de l'écran disparaît tout seul.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const closeMenu = () => menu.current?.removeAttribute("open");
  const open = (next: Panel) => {
    closeMenu();
    setPanel(next);
  };
  const run = (action: () => Promise<{ error?: string }>, done?: string) => {
    closeMenu();
    startTransition(async () => {
      const result = await action();
      setMessage(result?.error ?? done ?? "");
    });
  };

  async function copyLink() {
    closeMenu();
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setMessage(t(locale, "linkCopiedLabel"));
    } catch {
      setMessage(t(locale, "shareCopyFailed"));
    }
  }

  return (
    <>
      <details className="report post-menu" ref={menu}>
        <summary className="icon-round" aria-label={t(locale, "morePublicationActions")} title={t(locale, "morePublicationActions")}>
          <Icon name="dots" size={22} />
        </summary>
        <div className="report-box post-menu-box">
          {meId === review.user_id ? (
            <>
              <button type="button" onClick={() => open("edit")}>
                {t(locale, "editPublication")}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  run(
                    () => setCommentsOff(review.id, !review.commentsOff),
                    t(locale, review.commentsOff ? "commentsNowOn" : "commentsNowOff"),
                  )
                }
              >
                {t(locale, review.commentsOff ? "turnCommentsOn" : "turnCommentsOff")}
              </button>
              <button type="button" className="danger" onClick={() => open("delete")}>
                {t(locale, "deleteLabel")}
              </button>
            </>
          ) : (
            <>
              {meId && (
                <button type="button" className="danger" onClick={() => open("report")}>
                  {t(locale, "reportLabel")}
                </button>
              )}
              {meId && review.following && (
                <button
                  type="button"
                  className="danger"
                  disabled={pending}
                  onClick={() => run(() => unfollowAuthor(review.user_id), t(locale, "unfollowed").replace("{name}", name))}
                >
                  {t(locale, "unfollowLabel")}
                </button>
              )}
              <button type="button" onClick={() => open("about")}>
                {t(locale, "aboutAccount")}
              </button>
              <button type="button" onClick={copyLink}>
                {t(locale, "copyShareLink")}
              </button>
              {meId && (
                <button type="button" disabled={pending} onClick={() => run(() => hideReview(review.id, onPage))}>
                  {t(locale, "hidePublication")}
                </button>
              )}
              {!onPage && <Link href={path}>{t(locale, "openPublication")}</Link>}
            </>
          )}
        </div>
      </details>

      {panel === "report" && (
        <PostDialog title={t(locale, "reportPublication")} locale={locale} onClose={() => setPanel(null)}>
          <ReportForm reviewId={review.id} locale={locale} />
        </PostDialog>
      )}
      {panel === "about" && (
        <PostDialog title={t(locale, "aboutAccount")} locale={locale} onClose={() => setPanel(null)}>
          <About author={review.profile} userId={review.user_id} locale={locale} />
        </PostDialog>
      )}
      {panel === "edit" && (
        <PostDialog title={t(locale, "editPublication")} locale={locale} onClose={() => setPanel(null)}>
          <EditForm
            review={review}
            locale={locale}
            onDone={() => {
              setPanel(null);
              setMessage(t(locale, "publicationUpdated"));
            }}
          />
        </PostDialog>
      )}
      {panel === "delete" && (
        <PostDialog title={t(locale, "deletePublicationTitle")} locale={locale} onClose={() => setPanel(null)}>
          <DeleteForm reviewId={review.id} title={review.title} leave={onPage} locale={locale} onCancel={() => setPanel(null)} />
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

// Fenêtre au centre de l'écran (en bas sur téléphone). Échap, la croix ou un clic à côté la ferment.
function PostDialog({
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

function ReportForm({ reviewId, locale }: { reviewId: number; locale: Locale }) {
  const [reason, setReason] = useState("");
  const [state, setState] = useState<{ error?: string; done?: boolean }>({});
  const [pending, startTransition] = useTransition();
  if (state.done) return <p role="status">{t(locale, "publicationReported")}</p>;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (reason) startTransition(async () => setState(await reportReview(reviewId, reason)));
      }}
    >
      <fieldset className="post-reasons">
        <legend>{t(locale, "reportReason")}</legend>
        {REASONS.map(([value, label]) => (
          <label key={value}>
            <input type="radio" name="reason" value={value} required onChange={() => setReason(value)} />
            {t(locale, label)}
          </label>
        ))}
      </fieldset>
      {state.error && <p className="error">{state.error}</p>}
      <div className="post-dialog-actions">
        <button className="btn gold" disabled={pending}>
          {t(locale, "sendReport")}
        </button>
      </div>
    </form>
  );
}

function About({ author, userId, locale }: { author: Author; userId: string; locale: Locale }) {
  const [info, setInfo] = useState<AccountInfo | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    getAccountInfo(userId)
      .then((result) => {
        if (!active) return;
        if (result) setInfo(result);
        else setFailed(true);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div className="post-about">
      <div className="post-about-who">
        <Avatar user={author} />
        <span>
          <b>{author.display_name}</b>
          <small>@{author.username}</small>
        </span>
      </div>
      {failed ? (
        <p className="error">{t(locale, "accountInfoFailed")}</p>
      ) : (
        <>
          {info?.bio && <p>{info.bio}</p>}
          <dl aria-busy={!info}>
            <div>
              <dt>{t(locale, "memberSince")}</dt>
              <dd>
                {info ? new Date(info.createdAt).toLocaleDateString(locale, { month: "long", year: "numeric" }) : "…"}
              </dd>
            </div>
            <div>
              <dt>{t(locale, "accountReviews")}</dt>
              <dd>{info ? info.reviews : "…"}</dd>
            </div>
            <div>
              <dt>{t(locale, "accountFollowers")}</dt>
              <dd>{info ? info.followers : "…"}</dd>
            </div>
          </dl>
        </>
      )}
      <div className="post-dialog-actions">
        <Link href={`/profil/${author.username}`} className="btn gold">
          {t(locale, "viewProfile")}
        </Link>
      </div>
    </div>
  );
}

function EditForm({ review, locale, onDone }: { review: MenuReview; locale: Locale; onDone: () => void }) {
  const [rating, setRating] = useState(review.rating);
  const [heart, setHeart] = useState(review.heart);
  const [body, setBody] = useState(review.body);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await updateReviewFromCard(review.id, { rating, heart, body });
          if (result.error) setError(result.error);
          else onDone();
        });
      }}
    >
      <p className="post-dialog-title">{review.title}</p>
      <div className="picker-row">
        <div className="picker" role="radiogroup" aria-label={t(locale, "yourRating")}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n}/5`}
              className={n <= rating ? "on" : undefined}
              onClick={() => setRating(n)}
            >
              ★
            </button>
          ))}
        </div>
        <button type="button" className="heart-toggle" aria-pressed={heart} onClick={() => setHeart(!heart)}>
          {heart ? "♥" : "♡"} {t(locale, "favoriteHeart")}
        </button>
      </div>
      <label className="post-edit-text">
        {t(locale, "publicationText")}
        <textarea value={body} maxLength={2000} rows={6} onChange={(event) => setBody(event.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      <div className="post-dialog-actions">
        <button className="btn gold" disabled={pending}>
          {t(locale, "savePublication")}
        </button>
      </div>
    </form>
  );
}

function DeleteForm({
  reviewId,
  title,
  leave,
  locale,
  onCancel,
}: {
  reviewId: number;
  title: string;
  leave: boolean;
  locale: Locale;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <>
      <p className="post-dialog-title">{title}</p>
      <p>{t(locale, "confirmDeletePublication")}</p>
      {error && <p className="error">{error}</p>}
      <div className="post-dialog-actions">
        <button type="button" className="btn ghost" onClick={onCancel} autoFocus>
          {t(locale, "cancelLabel")}
        </button>
        <button
          type="button"
          className="btn danger-btn"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await deleteReviewFromCard(reviewId, leave);
              if (result?.error) setError(result.error);
            })
          }
        >
          {t(locale, "deletePermanently")}
        </button>
      </div>
    </>
  );
}
