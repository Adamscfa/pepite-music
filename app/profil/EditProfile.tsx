"use client";

import Icon from "@/components/Icon";
import { useActionState, useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Author } from "@/lib/data";
import { updateProfile, type ProfileState } from "./actions";
import Avatar from "@/components/Avatar";
import { type Locale, t } from "@/lib/i18n";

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
    <section className="profile-editor" aria-label={tx("editProfile")}>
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
            <Icon name="camera" />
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
        <small className="small">{tx("acceptedPhoto")}</small>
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

      <section className="profile-editor-section">
        <div className="profile-editor-section-head">
          <h2>{tx("about")}</h2>
          {editing !== "bio" && (
            <button
              type="button"
              className="profile-editor-pencil"
              aria-label={tx("editAbout")}
              onClick={() => setEditing("bio")}
            >
              <Icon name="pen" />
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
      </section>

      <section className="profile-editor-section">
        <div className="profile-editor-section-head">
          <h2>{tx("name")}</h2>
          {editing !== "name" && (
            <button
              type="button"
              className="profile-editor-pencil"
              aria-label={tx("editName")}
              onClick={() => setEditing("name")}
            >
              <Icon name="pen" />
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
          <h1 className="profile-editor-value">{user.display_name}</h1>
        )}
      </section>

      <section className="profile-editor-section">
        <div className="profile-editor-section-head">
          <h2>{tx("identifier")}</h2>
          {editing !== "username" && (
            <button
              type="button"
              className="profile-editor-pencil"
              aria-label={`${tx("clickToEditIdentifier")} ${tx("identifier").toLowerCase()}`}
              onClick={() => setEditing("username")}
            >
              <Icon name="pen" />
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
          <p className="profile-editor-value">@{user.username}</p>
        )}
      </section>
    </section>
  );
}
