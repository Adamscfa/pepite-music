"use client";

import { useActionState, useEffect, useRef, useState, type RefObject } from "react";
import { addComment, type FormState } from "@/app/social-actions";
import type { Author } from "@/lib/data";
import { t } from "@/lib/i18n";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { useLocale } from "./LocaleProvider";

const EMOJIS = ["❤️", "🙌", "🔥", "👏", "😢", "😍", "😮", "😂"];

// Champ « Écrire un commentaire… » avec le bouton d'envoi, pour un avis ou en réponse à un commentaire.
export default function CommentForm({
  reviewId,
  parentId,
  me,
  placeholder,
  autoFocus = false,
  inputRef,
  emojiRow = false,
  onDone,
}: {
  reviewId: number;
  parentId?: number;
  me?: Author | null;
  placeholder?: string;
  autoFocus?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  // Émojis toujours visibles au-dessus du champ, au lieu d'un bouton qui les ouvre.
  emojiRow?: boolean;
  onDone?: () => void;
}) {
  const locale = useLocale();
  const [state, action, pending] = useActionState<FormState, FormData>(addComment, {});
  const [emojiOpen, setEmojiOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const ownInput = useRef<HTMLInputElement>(null);
  const bodyInput = inputRef ?? ownInput;
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  // On vide le champ une fois le commentaire envoyé.
  useEffect(() => {
    if (state.done) {
      form.current?.reset();
      done.current?.();
    }
  }, [state]);

  const emojis = EMOJIS.map((emoji) => (
    <button
      key={emoji}
      type="button"
      aria-label={`${t(locale, "insertEmoji")} ${emoji}`}
      onClick={() => {
        const input = bodyInput.current;
        if (!input) return;
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? start;
        input.setRangeText(emoji, start, end, "end");
        input.focus();
        setEmojiOpen(false);
      }}
    >
      {emoji}
    </button>
  ));

  return (
    <form action={action} ref={form} className="comment-form" onSubmit={() => setEmojiOpen(false)}>
      {emojiRow && (
        <div className="comment-emoji-row" role="group" aria-label={t(locale, "commentReactionsLabel")}>
          {emojis}
        </div>
      )}
      {me && <Avatar user={me} />}
      <input type="hidden" name="review_id" value={reviewId} />
      {parentId && <input type="hidden" name="parent_id" value={parentId} />}
      <div className="comment-field">
        {!emojiRow && (
          <button
            type="button"
            className="comment-emoji-toggle"
            aria-label={t(locale, "commentReactionsLabel")}
            aria-expanded={emojiOpen}
            onClick={() => setEmojiOpen(!emojiOpen)}
          >
            <Icon name="smile" size={20} />
          </button>
        )}
        {!emojiRow && emojiOpen && (
          <div className="comment-emoji-bar" role="group" aria-label={t(locale, "commentReactionsLabel")}>
            {emojis}
          </div>
        )}
        <input
          ref={bodyInput}
          name="body"
          required
          maxLength={500}
          placeholder={placeholder ?? t(locale, "commentPlaceholder")}
          aria-label={t(locale, parentId ? "replyAriaLabel" : "commentAriaLabel")}
          autoComplete="off"
          autoFocus={autoFocus}
        />
        <button className="send" disabled={pending} aria-label={t(locale, pending ? "sending" : "sendComment")}>
          <Icon name="send" size={18} />
        </button>
      </div>
      {state.error && <p className="error">{state.error}</p>}
    </form>
  );
}
