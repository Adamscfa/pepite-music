"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { deleteComment, toggleCommentLike } from "@/app/social-actions";
import type { Author, Comment } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import Avatar from "./Avatar";
import CommentForm from "./CommentForm";
import DemoBadge from "./DemoBadge";
import MentionText from "./MentionText";
import Icon from "./Icon";
import { useLocale } from "./LocaleProvider";

type Sort = "top" | "recent" | "old";

// Au-delà de ce niveau, les réponses ne sont plus décalées vers la droite (lisible sur téléphone).
const MAX_INDENT = 3;

type Ctx = {
  reviewId: number;
  authorId: string;
  me: Author | null;
  meId: string | null;
  childrenOf: Map<number, Comment[]>;
  canWrite: boolean;
  replying: number | null;
  setReplying: (id: number | null) => void;
  locale: Locale;
};

// Tous les commentaires d'un avis, avec les réponses rangées sous le commentaire auquel elles répondent.
export default function CommentThread({
  reviewId,
  authorId,
  comments,
  me,
  meId,
  closed = false,
  sheet = false,
  loading = false,
  loadError,
  onCommentAdded,
}: {
  reviewId: number;
  authorId: string;
  comments: Comment[];
  me: Author | null;
  meId: string | null;
  // Commentaires fermés : seul le propriétaire de la publication peut encore écrire.
  closed?: boolean;
  sheet?: boolean;
  loading?: boolean;
  loadError?: string;
  onCommentAdded?: () => void;
}) {
  const locale = useLocale();
  const [sort, setSort] = useState<Sort>("top");
  const [replying, setReplying] = useState<number | null>(null);
  const sorts: { id: Sort; label: string }[] = [
    { id: "top", label: t(locale, "sortTop") },
    { id: "recent", label: t(locale, "sortNewest") },
    { id: "old", label: t(locale, "sortOldest") },
  ];

  const { roots, childrenOf } = useMemo(() => {
    const ids = new Set(comments.map((c) => c.id));
    const childrenOf = new Map<number, Comment[]>();
    const roots: Comment[] = [];
    for (const c of comments) {
      if (c.parent_id && ids.has(c.parent_id)) {
        childrenOf.set(c.parent_id, [...(childrenOf.get(c.parent_id) ?? []), c]);
      } else roots.push(c);
    }
    return { roots, childrenOf };
  }, [comments]);

  const sorted = useMemo(() => {
    const byDate = (a: Comment, b: Comment) => a.created_at.localeCompare(b.created_at);
    const list = [...roots];
    if (sort === "old") return list.sort(byDate);
    if (sort === "recent") return list.sort((a, b) => byDate(b, a));
    // « Top » : les plus aimés, puis ceux qui ont le plus de réponses.
    return list.sort(
      (a, b) =>
        b.likes - a.likes ||
        (childrenOf.get(b.id)?.length ?? 0) - (childrenOf.get(a.id)?.length ?? 0) ||
        byDate(b, a),
    );
  }, [roots, sort, childrenOf]);

  const locked = closed && meId !== authorId;
  const ctx: Ctx = { reviewId, authorId, me, meId, canWrite: Boolean(me) && !locked, childrenOf, replying, setReplying, locale };

  return (
    <section className={`thread-box${sheet ? " thread-box-sheet" : ""}`} id={sheet ? undefined : "commentaires"}>
      <h2 className="thread-title">
        <Icon name="comment" size={22} filled /> {t(locale, "commentsHeading").replace("{count}", String(comments.length))}
      </h2>

      <div className="thread-new">
        {locked ? (
          <p className="small thread-closed">{t(locale, "commentsClosed")}</p>
        ) : me ? (
          <CommentForm
            reviewId={reviewId}
            me={me}
            placeholder={t(locale, "addCommentPlaceholder")}
            onDone={onCommentAdded}
          />
        ) : (
          <p className="small">
            <Link href="/connexion" className="link-btn">
              {t(locale, "signInToComment")}
            </Link>{" "}
            {t(locale, "commentLoginSuffix")}
          </p>
        )}
      </div>

      {comments.length > 0 ? (
        <>
          <div className="sort-chips" role="group" aria-label={t(locale, "sortComments")}>
            {sorts.map((s) => (
              <button key={s.id} type="button" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <ul className="comments">
            {sorted.map((c) => (
              <CommentItem key={c.id} comment={c} depth={0} ctx={ctx} />
            ))}
          </ul>
        </>
      ) : (
        <p className="thread-empty" role={loadError ? "alert" : loading ? "status" : undefined}>
          {loadError ?? (loading
            ? t(locale, "loadingComments")
            : `${t(locale, "noCommentsYet")}${locked ? "" : ` ${t(locale, "startDiscussion")}`}`)}
        </p>
      )}
    </section>
  );
}

function CommentItem({ comment: c, depth, ctx }: { comment: Comment; depth: number; ctx: Ctx }) {
  const replies = ctx.childrenOf.get(c.id) ?? [];
  // Les réponses sont repliées par défaut, quel que soit leur nombre.
  const [open, setOpen] = useState(false);
  const total = countAll(c.id, ctx.childrenOf);

  return (
    <li className="comment" id={`c-${c.id}`}>
      <Link href={`/profil/${c.profile.username}`} className="comment-avatar" aria-label={c.profile.display_name}>
        <Avatar user={c.profile} />
      </Link>
      <div className="comment-main">
        <div className="comment-content-row">
          <div className="comment-copy">
            <div className="comment-head">
              <Link href={`/profil/${c.profile.username}`} className="link-under">
                <b>{c.profile.display_name}</b>
              </Link>
              <DemoBadge show={c.profile.is_demo} />
              {c.user_id === ctx.authorId && <span className="comment-author-badge">{t(ctx.locale, "reviewAuthor")}</span>}
              <span>{timeAgo(c.created_at, ctx.locale)}</span>
              {ctx.meId === c.user_id && (
                <details className="comment-more">
                  <summary aria-label={t(ctx.locale, "moreActions")}>
                    <Icon name="dots" size={18} />
                  </summary>
                  <form action={deleteComment} className="comment-pop">
                    <input type="hidden" name="comment_id" value={c.id} />
                    <button type="submit">{t(ctx.locale, "deleteComment")}</button>
                  </form>
                </details>
              )}
            </div>
            <p className="comment-body">
              <MentionText text={c.body} />
            </p>
            <div className="comment-actions">
              {ctx.canWrite && (
                <button
                  type="button"
                  className="text-btn"
                  aria-expanded={ctx.replying === c.id}
                  onClick={() => ctx.setReplying(ctx.replying === c.id ? null : c.id)}
                >
                  {t(ctx.locale, "replyLabel")}
                </button>
              )}
            </div>

            {ctx.replying === c.id && (
              <div className="reply-form">
                <CommentForm
                  reviewId={ctx.reviewId}
                  parentId={c.id}
                  me={ctx.me}
                  placeholder={t(ctx.locale, "replyPlaceholder").replace("{name}", c.profile.display_name)}
                  autoFocus
                  onDone={() => {
                    ctx.setReplying(null);
                    setOpen(true);
                  }}
                />
              </div>
            )}

            {replies.length > 0 && (
              <>
                <button type="button" className="toggle-replies" aria-expanded={open} onClick={() => setOpen(!open)}>
                  <Icon name="chevron" size={16} />
                  {open
                    ? t(ctx.locale, "hideReplies")
                    : (total === 1 ? t(ctx.locale, "showOneReply") : t(ctx.locale, "showManyReplies")).replace(
                        "{count}",
                        String(total),
                      )}
                </button>
                {open && (
                  <ul className={depth + 1 < MAX_INDENT ? "comments replies" : "comments replies flat"}>
                    {replies.map((r) => (
                      <CommentItem key={r.id} comment={r} depth={depth + 1} ctx={ctx} />
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          <div className="comment-like-slot">
            <CommentLike comment={c} canLike={Boolean(ctx.me)} locale={ctx.locale} />
          </div>
        </div>
      </div>
    </li>
  );
}

// Nombre de réponses sous un commentaire, à tous les niveaux.
function countAll(id: number, childrenOf: Map<number, Comment[]>): number {
  return (childrenOf.get(id) ?? []).reduce((n, r) => n + 1 + countAll(r.id, childrenOf), 0);
}

function CommentLike({ comment, canLike, locale }: { comment: Comment; canLike: boolean; locale: Locale }) {
  const [state, setState] = useState({ likes: comment.likes, liked: comment.liked });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const pendingRef = useRef(false);
  if (!canLike) {
    return (
      <Link href="/connexion" className="heart-btn" title={t(locale, "loginToLikeComment")}>
        <Icon name="heart" size={14} filled={state.liked} /> <span>{state.likes}</span>
      </Link>
    );
  }

  async function handleToggle() {
    if (pendingRef.current) return;
    const previous = state;
    const nextLiked = !previous.liked;
    const nextState = { liked: nextLiked, likes: Math.max(0, previous.likes + (nextLiked ? 1 : -1)) };
    pendingRef.current = true;
    setState(nextState);
    setPending(true);
    setError("");

    try {
      const result = await toggleCommentLike(comment.id, nextLiked, nextState.likes);
      if (result.error) {
        setState(previous);
        setError(result.error);
      } else {
        setState({ liked: result.liked, likes: result.likes });
      }
    } catch (actionError) {
      console.error("J'aime du commentaire impossible :", actionError);
      setState(previous);
      setError(t(locale, "commentLikeFailed"));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <span className="comment-like-control">
      <button
        type="button"
        className="heart-btn"
        aria-pressed={state.liked}
        aria-label={`${t(locale, state.liked ? "unlikeComment" : "likeComment")}: ${state.likes}`}
        aria-busy={pending}
        disabled={pending}
        onClick={handleToggle}
      >
        <Icon name="heart" size={14} filled={state.liked} /> <span>{state.likes}</span>
      </button>
      {error && <span className="comment-like-error" role="alert">{error}</span>}
    </span>
  );
}
