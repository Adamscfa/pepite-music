"use client";

import { useState, useTransition } from "react";
import { deleteReviewFromCard } from "@/app/social-actions";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import Icon from "./Icon";

export default function DeleteReviewButton({ reviewId, locale }: { reviewId: number; locale: Locale }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function removePublication() {
    if (!window.confirm(t(locale, "confirmDeletePublication"))) return;
    setError("");
    startTransition(async () => {
      const result = await deleteReviewFromCard(reviewId);
      if (result.error) setError(result.error);
    });
  }

  return (
    <>
      <button
        type="button"
        className="icon-round delete-review"
        aria-label={t(locale, "deletePublication")}
        title={t(locale, "deletePublication")}
        disabled={pending}
        onClick={removePublication}
      >
        <Icon name="trash" size={18} />
      </button>
      {error && <span className="error">{error}</span>}
    </>
  );
}
