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

// Les réponses s'affichent par paquets, pour ne pas noyer les autres commentaires.
const REPLIES_STEP = 5;

type Ctx = {
  reviewId: number;
  authorId: string;
  me: Author | null;
  meId: string | null;
  canWrite: boolean;
  // Dans le panneau, on répond depuis l'unique barre du bas ; sur la page d'un avis, sous le commentaire.
  sheet: boolean;
  replying: Comment | null;
  startReply: (comment: Comment) => void;
  onReplied: (parent: Comment) => void;
  onChanged?: () => void;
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
  onChanged,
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
  // Appelé après un ajout ou une suppression, pour relire la liste.
  onChanged?: () => void;
}) {
  const locale = useLocale();
  const [sort, setSort] = useState<Sort>("top");
  const [replying, setReplying] = useState<Comment | null>(null);
  // Nombre de réponses affichées sous chaque commentaire (0 : repliées).
  const [shown, setShown] = useState<Record<number, number>>({});
  // Commentaires qu'on vient d'écrire : ils restent en tête, quel que soit le tri.
  const [posted, setPosted] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const sorts: { id: Sort; label: string }[] = [
    { id: "top", label: t(locale, "sortTop") },
    { id: "recent", label: t(locale, "sortNewest") },
    { id: "old", label: t(locale, "sortOldest") },
  ];

  // Deux niveaux seulement : toutes les réponses d'une discussion se suivent sous le premier commentaire.
  const { roots, repliesOf, rootOf, byId } = useMemo(() => {
    const byId = new Map(comments.map((c) => [c.id, c]));
    const rootOf = (c: Comment): Comment => {
      let root = c;
      for (let parent = byId.get(root.parent_id ?? -1); parent; parent = byId.get(root.parent_id ?? -1)) root = parent;
      return root;
    };
    const roots: Comment[] = [];
    const repliesOf = new Map<number, Comment[]>();
    for (const c of comments) {
      const root = rootOf(c);
      if (root === c) roots.push(c);
      else repliesOf.set(root.id, [...(repliesOf.get(root.id) ?? []), c]);
    }
    return { roots, repliesOf, rootOf, byId };
  }, [comments]);

  const sorted = useMemo(() => {
    const byDate = (a: Comment, b: Comment) => a.created_at.localeCompare(b.created_at);
    const list = [...roots];
    if (sort === "old") list.sort(byDate);
    else if (sort === "recent") list.sort((a, b) => byDate(b, a));
    // « Top » : les plus aimés, puis ceux qui ont le plus de réponses.
    else
      list.sort(
        (a, b) =>
          b.likes - a.likes ||
          (repliesOf.get(b.id)?.length ?? 0) - (repliesOf.get(a.id)?.length ?? 0) ||
          byDate(b, a),
      );
    if (!posted) return list;
    const mine = roots
      .filter((c) => c.user_id === meId)
      .sort((a, b) => byDate(b, a))
      .slice(0, posted);
    return [...mine, ...list.filter((c) => !mine.includes(c))];
  }, [roots, sort, repliesOf, posted, meId]);

  const locked = closed && meId !== authorId;
  const ctx: Ctx = {
    reviewId,
    authorId,
    me,
    meId,
    canWrite: Boolean(me) && !locked,
    sheet,
    replying,
    startReply: (comment) => {
      setReplying(!sheet && replying?.id === comment.id ? null : comment);
      // Tout de suite, pendant l'appui : sinon le clavier du téléphone ne s'ouvre pas.
      if (sheet) input.current?.focus();
    },
    onReplied: (parent) => {
      setReplying(null);
      setShown((all) => ({ ...all, [rootOf(parent).id]: Infinity }));
      onChanged?.();
    },
    onChanged,
    locale,
  };
  const replyTo = sheet ? replying : null;

  return (
    <section className={`thread-box${sheet ? " thread-box-sheet" : ""}`} id={sheet ? undefined : "commentaires"}>
      <h2 className="thread-title">
        <Icon name="comment" size={22} filled /> {t(locale, "commentsHeading").replace("{count}", String(comments.length))}
      </h2>

      <div className="thread-new">
        {locked ? (
          <p className="small thread-closed">{t(locale, "commentsClosed")}</p>
        ) : me ? (
          <>
            {replyTo && (
              <div className="replying-to">
                <span>{t(locale, "replyingTo").replace("{name}", replyTo.profile.display_name)}</span>
                <button type="button" aria-label={t(locale, "cancel")} onClick={() => setReplying(null)}>
                  <Icon name="close" size={16} />
                </button>
              </div>
            )}
            <CommentForm
              reviewId={reviewId}
              parentId={replyTo?.id}
              me={me}
              inputRef={input}
              emojiRow={sheet}
              placeholder={
                replyTo
                  ? t(locale, "replyPlaceholder").replace("{name}", replyTo.profile.display_name)
                  : t(locale, "addCommentPlaceholder")
              }
              onDone={() => {
                if (replyTo) return ctx.onReplied(replyTo);
                setPosted((n) => n + 1);
                list.current?.scrollTo({ top: 0 });
                onChanged?.();
              }}
            />
          </>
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
          <ul className="comments" ref={list}>
            {sorted.map((c) => {
              const replies = repliesOf.get(c.id) ?? [];
              const visible = replies.slice(0, shown[c.id] ?? 0);
              const left = replies.length - visible.length;
              return (
                <li key={c.id}>
                  <CommentItem comment={c} ctx={ctx} />
                  {visible.length > 0 && (
                    <ul className="replies">
                      {visible.map((r) => (
                        <li key={r.id}>
                          <CommentItem
                            comment={r}
                            ctx={ctx}
                            // Réponse à une réponse : on précise à qui elle s'adresse.
                            to={r.parent_id !== c.id ? byId.get(r.parent_id ?? -1)?.profile.display_name : undefined}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                  {replies.length > 0 && (
                    <div className="replies-more">
                      {left > 0 && (
                        <button
                          type="button"
                          onClick={() => setShown({ ...shown, [c.id]: visible.length + REPLIES_STEP })}
                        >
                          {t(locale, left === 1 ? "showOneReply" : "showManyReplies").replace("{count}", String(left))}
                        </button>
                      )}
                      {visible.length > 0 && (
                        <button type="button" onClick={() => setShown({ ...shown, [c.id]: 0 })}>
                          {t(locale, "hideReplies")}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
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

function CommentItem({ comment: c, to, ctx }: { comment: Comment; to?: string; ctx: Ctx }) {
  const replying = ctx.replying?.id === c.id;

  return (
    <article className={`comment${ctx.sheet && replying ? " is-replying" : ""}`} id={`c-${c.id}`}>
      <Link href={`/profil/${c.profile.username}`} className="comment-avatar" aria-label={c.profile.display_name}>
        <Avatar user={c.profile} />
      </Link>
      <div className="comment-main">
        <div className="comment-head">
          <Link href={`/profil/${c.profile.username}`} className="link-under">
            <b>{c.profile.display_name}</b>
          </Link>
          <DemoBadge show={c.profile.is_demo} />
          {c.user_id === ctx.authorId && <span className="comment-author-badge">{t(ctx.locale, "reviewAuthor")}</span>}
          {to && (
            <span className="comment-to">
              <Icon name="chevron" size={12} /> {to}
            </span>
          )}
        </div>
        <p className="comment-body">
          <MentionText text={c.body} />
        </p>
        <div className="comment-actions">
          <span>{timeAgo(c.created_at, ctx.locale)}</span>
          {ctx.canWrite && (
            <button
              type="button"
              className="text-btn"
              aria-expanded={ctx.sheet ? undefined : replying}
              onClick={() => ctx.startReply(c)}
            >
              {t(ctx.locale, "replyLabel")}
            </button>
          )}
          {ctx.meId === c.user_id && (
            <details className="comment-more">
              <summary aria-label={t(ctx.locale, "moreActions")}>
                <Icon name="dots" size={18} />
              </summary>
              <form
                action={async (formData) => {
                  await deleteComment(formData);
                  ctx.onChanged?.();
                }}
                className="comment-pop"
              >
                <input type="hidden" name="comment_id" value={c.id} />
                <button type="submit">{t(ctx.locale, "deleteComment")}</button>
              </form>
            </details>
          )}
        </div>
        {!ctx.sheet && replying && (
          <div className="reply-form">
            <CommentForm
              reviewId={ctx.reviewId}
              parentId={c.id}
              me={ctx.me}
              placeholder={t(ctx.locale, "replyPlaceholder").replace("{name}", c.profile.display_name)}
              autoFocus
              onDone={() => ctx.onReplied(c)}
            />
          </div>
        )}
      </div>
      <CommentLike comment={c} canLike={Boolean(ctx.me)} locale={ctx.locale} />
    </article>
  );
}

function CommentLike({ comment, canLike, locale }: { comment: Comment; canLike: boolean; locale: Locale }) {
  const [state, setState] = useState({ likes: comment.likes, liked: comment.liked });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const pendingRef = useRef(false);
  if (!canLike) {
    return (
      <Link href="/connexion" className="heart-btn" aria-label={`${t(locale, "loginToLikeComment")}: ${state.likes}`}>
        <Icon name="heart" size={18} filled={state.liked} /> <span>{state.likes || ""}</span>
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
        <Icon name="heart" size={18} filled={state.liked} /> <span>{state.likes || ""}</span>
      </button>
      {error && <span className="comment-like-error" role="alert">{error}</span>}
    </span>
  );
}
