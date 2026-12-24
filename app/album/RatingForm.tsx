"use client";

import Icon from "@/components/Icon";
import { useActionState, useState } from "react";
import { deleteReview, saveReview, type ReviewState } from "./actions";

export default function RatingForm({
  albumId,
  trackId,
  initialRating,
  initialBody,
  initialHeart,
}: {
  albumId: number;
  trackId?: number;
  initialRating: number;
  initialBody: string;
  initialHeart: boolean;
}) {
  const [rating, setRating] = useState(initialRating);
  const [heart, setHeart] = useState(initialHeart);
  const [state, action, pending] = useActionState<ReviewState, FormData>(saveReview, {});
  // Vrai juste après « Supprimer ma note » : on vide le formulaire et on cache le message.
  const [deleted, setDeleted] = useState(false);
  const editing = initialRating > 0;

  return (
    <div className="box rate">
      <h2>Ta note</h2>
      <form action={action} onSubmit={() => setDeleted(false)}>
        <input type="hidden" name="album_id" value={albumId} />
        <input type="hidden" name="track_id" value={trackId ?? ""} />
        <input type="hidden" name="rating" value={rating} />
        <input type="hidden" name="heart" value={heart ? "1" : ""} />
        <div className="picker-row">
          <div className="picker" role="radiogroup" aria-label="Ta note">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                className={n <= rating ? "on" : undefined}
                onClick={() => setRating(n)}
              >
                ★
              </button>
            ))}
          </div>
        </div>
        {/* La suite n'apparaît qu'une fois la note choisie. */}
        {rating ? (
          <>
            <button
              type="button"
              className="heart-toggle"
              aria-pressed={heart}
              title="Coup de cœur : tu adores vraiment"
              onClick={() => setHeart(!heart)}
            >
              <Icon name="heart" size={16} filled={heart} /> Coup de cœur
            </button>
            <textarea
              name="body"
              defaultValue={deleted ? "" : initialBody}
              maxLength={2000}
              placeholder={trackId ? "Qu'as-tu pensé de ce titre ? (facultatif)" : "Qu'as-tu pensé de cet album ? (facultatif)"}
              aria-label="Ton avis"
            />
            <div className="row">
              <span className="small">Ton avis apparaîtra dans le fil.</span>
              <button className="btn gold" disabled={pending}>
                {pending ? "Envoi…" : editing ? "Mettre à jour" : "Publier"}
              </button>
            </div>
          </>
        ) : (
          <p className="small rate-hint">Touche une étoile pour noter.</p>
        )}
        {state.error && <p className="error">{state.error}</p>}
        {state.saved && !pending && !deleted && (
          <p className="success pop" key={state.at}>
            Avis publié dans le fil.
          </p>
        )}
      </form>
      {editing && (
        <form
          action={async (formData) => {
            await deleteReview(formData);
            setRating(0);
            setHeart(false);
            setDeleted(true);
          }}
          style={{ marginTop: 10 }}
        >
          <input type="hidden" name="album_id" value={albumId} />
          <input type="hidden" name="track_id" value={trackId ?? ""} />
          <button className="btn ghost">Supprimer ma note</button>
        </form>
      )}
    </div>
  );
}
