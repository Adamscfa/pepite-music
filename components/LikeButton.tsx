"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { toggleLike } from "@/app/social-actions";
import { t } from "@/lib/i18n";
import Icon from "./Icon";
import { useLocale } from "./LocaleProvider";

// Le cœur change tout de suite, la base suit en arrière-plan.
export default function LikeButton({
  reviewId,
  likes,
  liked,
  canLike,
}: {
  reviewId: number;
  likes: number;
  liked: boolean;
  canLike: boolean;
}) {
  const locale = useLocale();
  const [state, setState] = useOptimistic({ likes, liked });
  const [, startTransition] = useTransition();

  if (!canLike) {
    return (
      <Link href="/connexion" className="action" title="Connecte-toi pour aimer">
        <Icon name="thumb" size={22} />
        <span className="action-label">{t(locale, "likeActionLabel")}</span>
        <span className="action-count">{likes}</span>
      </Link>
    );
  }
  return (
    <button
      type="button"
      className="action like-action"
      aria-pressed={state.liked}
      aria-label={`${t(locale, state.liked ? "unlikeActionLabel" : "likeActionLabel")}: ${state.likes}`}
      onClick={() =>
        startTransition(async () => {
          const next = !state.liked;
          setState({ liked: next, likes: state.likes + (next ? 1 : -1) });
          await toggleLike(reviewId, next);
        })
      }
    >
      <Icon name="thumb" size={22} filled={state.liked} />
      <span className="action-label">{t(locale, "likeActionLabel")}</span>
      <span className="action-count">{state.likes}</span>
    </button>
  );
}
