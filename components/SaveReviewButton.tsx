"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toggleSavedReview } from "@/app/social-actions";
import { t } from "@/lib/i18n";
import { useLocale } from "./LocaleProvider";
import Icon from "./Icon";

export default function SaveReviewButton({
  reviewId,
  saved: initialSaved,
  canSave,
}: {
  reviewId: number;
  saved: boolean;
  canSave: boolean;
}) {
  const locale = useLocale();
  const [saved, setSaved] = useState(initialSaved);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const label = t(locale, saved ? "removeSavedReview" : "saveReviewAction");
  const commonProps = {
    className: `action save-review-action${saved ? " is-saved" : ""}`,
    "aria-label": label,
    title: label,
    "aria-pressed": saved,
  };

  if (!canSave) {
    return (
      <Link
        href="/connexion"
        className="action"
        aria-label={t(locale, "loginToSaveReview")}
        title={t(locale, "loginToSaveReview")}
      >
        <Icon name="bookmark" size={22} filled={saved} />
      </Link>
    );
  }

  return (
    <button
      type="button"
      {...commonProps}
      disabled={pending}
      onClick={() => {
        const next = !saved;
        setSaved(next);
        setError("");
        startTransition(async () => {
          const result = await toggleSavedReview(reviewId, next);
          if (result.error) {
            setSaved(!next);
            setError(result.error);
          }
        });
      }}
    >
      <Icon name="bookmark" size={22} filled={saved} />
      {error && <span className="save-review-error" role="alert">{error}</span>}
    </button>
  );
}
