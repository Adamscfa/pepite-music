"use client";

import { useActionState, useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Author } from "@/lib/data";
import { updateProfile, type ProfileState } from "./actions";
import Avatar from "@/components/Avatar";
import { type Locale, t } from "@/lib/i18n";

type ProfileFieldIconName = "about" | "name" | "username";

export default function EditProfile({ user, bio, locale }: { user: Author; bio: string; locale: Locale }) {
  const router = useRouter();
  const tx = (key: Parameters<typeof t>[1]) => t(locale, key);
  const [editing, setEditing] = useState<"name" | "bio" | "username" | null>(null);
  const updateAndRefresh = useCallback(
    async (previous: ProfileState, formData: FormData) => {
      const state = await updateProfile(previous, formData);
      if (state.saved) {
        setEditing(null);
        router.refresh();
      }
      return state;
    },
    [router],
  );
  const [avatarState, avatarAction, avatarPending] = useActionState<ProfileState, FormData>(updateAndRefresh, {});
  const [nameState, nameAction, namePending] = useActionState<ProfileState, FormData>(updateAndRefresh, {});
  const [bioState, bioAction, bioPending] = useActionState<ProfileState, FormData>(updateAndRefresh, {});
  const [usernameState, usernameAction, usernamePending] = useActionState<ProfileState, FormData>(updateAndRefresh, {});
  const avatarInput = useRef<HTMLInputElement>(null);

  return (
    <section className="profile-editor profile-editor-premium" aria-label={tx("editProfile")}>
      <div className="profile-editor-photo-panel">
        <form action={avatarAction} className="profile-editor-photo">
          <input type="hidden" name="locale" value={locale} />
          <input
            ref={avatarInput}
            className="profile-editor-file"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            aria-label={tx("chooseProfilePhoto")}
            onChange={(event) => {
              if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit();
            }}
          />
          <div className="profile-editor-avatar">
            <Avatar user={user} big />
            <button
              type="button"
              className="profile-editor-camera"
              aria-label={tx("addOrChangePhoto")}
              onClick={() => avatarInput.current?.click()}
              disabled={avatarPending}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 7h3l1.5-2h7L17 7h3v12H4z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
            </button>
          </div>
          <button
            type="button"
            className="btn ghost profile-editor-change-photo"
            onClick={() => avatarInput.current?.click()}
            disabled={avatarPending}
          >
            {avatarPending ? tx("sending") : tx("changePhoto")}
          </button>
          <small className="small profile-editor-photo-help">{tx("acceptedPhoto")}</small>
          {avatarState.error && <p className="error">{avatarState.error}</p>}
          {avatarState.saved && !avatarPending && <p className="success">{tx("photoUpdated")}</p>}
        </form>

        {user.avatar_url && (
          <form action={avatarAction} className="profile-editor-remove">
            <input type="hidden" name="remove_avatar" value="1" />
            <input type="hidden" name="locale" value={locale} />
            <button className="link-btn" disabled={avatarPending}>
              {tx("removePhoto")}
            </button>
          </form>
        )}
      </div>

      <div className="profile-editor-fields">
        <section className="profile-editor-section profile-editor-field">
          <div className="profile-editor-field-icon"><ProfileFieldIcon name="about" /></div>
          <div className="profile-editor-field-content">
            <div className="profile-editor-section-head">
              <h2>{tx("about")}</h2>
              {editing !== "bio" && (
                <button
                  type="button"
                  className="profile-editor-pencil"
                  aria-label={tx("editAbout")}
                  onClick={() => setEditing("bio")}
                >
                  <PencilIcon />
                </button>
              )}
            </div>
            {editing === "bio" ? (
              <form action={bioAction} className="profile-editor-form">
                <input type="hidden" name="locale" value={locale} />
                <textarea name="bio" defaultValue={bio} maxLength={200} rows={3} placeholder={tx("bioPlaceholder")} autoFocus />
                <div className="profile-editor-form-actions">
                  <button type="button" className="btn ghost" onClick={() => setEditing(null)} disabled={bioPending}>
                    {tx("cancel")}
                  </button>
                  <button className="btn" disabled={bioPending}>
                    {bioPending ? tx("saving") : tx("save")}
                  </button>
                </div>
                {bioState.error && <p className="error">{bioState.error}</p>}
                {bioState.saved && !bioPending && <p className="success">{tx("bioUpdated")}</p>}
              </form>
            ) : (
              <p className={bio ? "profile-editor-value" : "profile-editor-placeholder"}>
                {bio || tx("bioPlaceholder")}
              </p>
            )}
          </div>
        </section>

        <section className="profile-editor-section profile-editor-field">
          <div className="profile-editor-field-icon"><ProfileFieldIcon name="name" /></div>
          <div className="profile-editor-field-content">
            <div className="profile-editor-section-head">
              <h2>{tx("name")}</h2>
              {editing !== "name" && (
                <button
                  type="button"
                  className="profile-editor-pencil"
                  aria-label={tx("editName")}
                  onClick={() => setEditing("name")}
                >
                  <PencilIcon />
                </button>
              )}
            </div>
            {editing === "name" ? (
              <form action={nameAction} className="profile-editor-form">
                <input type="hidden" name="locale" value={locale} />
                <input name="display_name" defaultValue={user.display_name} required maxLength={40} autoFocus />
                <div className="profile-editor-form-actions">
                  <button type="button" className="btn ghost" onClick={() => setEditing(null)} disabled={namePending}>
                    {tx("cancel")}
                  </button>
                  <button className="btn" disabled={namePending}>
                    {namePending ? tx("saving") : tx("save")}
                  </button>
                </div>
                {nameState.error && <p className="error">{nameState.error}</p>}
                {nameState.saved && !namePending && <p className="success">{tx("nameUpdated")}</p>}
              </form>
            ) : (
              <p className="profile-editor-value profile-editor-name-value">{user.display_name}</p>
            )}
          </div>
        </section>

        <section className="profile-editor-section profile-editor-field">
          <div className="profile-editor-field-icon"><ProfileFieldIcon name="username" /></div>
          <div className="profile-editor-field-content">
            <div className="profile-editor-section-head">
              <h2>{tx("identifier")}</h2>
              {editing !== "username" && (
                <button
                  type="button"
                  className="profile-editor-pencil"
                  aria-label={`${tx("clickToEditIdentifier")} ${tx("identifier").toLowerCase()}`}
                  onClick={() => setEditing("username")}
                >
                  <PencilIcon />
                </button>
              )}
            </div>
            {editing === "username" ? (
              <form action={usernameAction} className="profile-editor-form">
                <input type="hidden" name="locale" value={locale} />
                <label className="small" htmlFor="profile-username">{tx("usernameDetail")}</label>
                <input
                  id="profile-username"
                  name="username"
                  defaultValue={user.username}
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[A-Za-z0-9_.]{3,20}"
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoFocus
                />
                <div className="profile-editor-form-actions">
                  <button type="button" className="btn ghost" onClick={() => setEditing(null)} disabled={usernamePending}>
                    {tx("cancel")}
                  </button>
                  <button className="btn" disabled={usernamePending}>
                    {usernamePending ? tx("saving") : tx("save")}
                  </button>
                </div>
                {usernameState.error && <p className="error">{usernameState.error}</p>}
                {usernameState.saved && !usernamePending && <p className="success">{tx("identifierUpdated")}</p>}
              </form>
            ) : (
              <p className="profile-editor-value profile-editor-name-value">@{user.username}</p>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}

function ProfileFieldIcon({ name }: { name: ProfileFieldIconName }) {
  if (name === "about") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" />
        <path d="M8 11.5h.01M12.5 11.5h.01M17 11.5h.01" />
      </svg>
    );
  }
  if (name === "name") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-1.5A5.5 5.5 0 0 1 9.5 14h5a5.5 5.5 0 0 1 5.5 5.5V21Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M16 8.5v5.25a2.25 2.25 0 0 1-4.5 0v-3a2.25 2.25 0 0 1 4.5 0v4.5a2.25 2.25 0 0 0 4.5 0" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m15 5 4 4M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
    </svg>
  );
}
