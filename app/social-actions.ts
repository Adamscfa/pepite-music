"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { areFriends, EMOJIS, getComments, getCurrentProfile, getProfileByUsername, weekStart } from "@/lib/data";
import type { Comment } from "@/lib/data";
import { getAlbum } from "@/lib/deezer";
import { t } from "@/lib/i18n";
import { pushTo } from "@/lib/push";
import { getLocale } from "@/lib/server-locale";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; done?: boolean };
export type CommentsResult = { comments: Comment[]; error?: string };

const LOGIN = "Connecte-toi d'abord.";

type Supabase = Awaited<ReturnType<typeof createClient>>;

// Auteur d'un avis, pour lui envoyer une notification sur son téléphone.
async function reviewOwner(supabase: Supabase, reviewId: number) {
  const { data } = await supabase.from("reviews").select("user_id").eq("id", reviewId).maybeSingle();
  return (data?.user_id as string | undefined) ?? null;
}

// Notifications sur le téléphone, envoyées après la réponse pour ne rien ralentir.
function notifyLater(supabase: Supabase, users: () => Promise<(string | null | undefined)[]>) {
  after(async () => {
    try {
      await pushTo(supabase, await users());
    } catch (error) {
      console.error("Notifications sur le téléphone : échec", error);
    }
  });
}
const FAILED = "Ça n'a pas marché. Réessaie dans un instant.";
const TOO_FAST = "Doucement ! Tu as beaucoup écrit en peu de temps. Attends une minute avant de recommencer.";

export async function loadReviewComments(reviewId: number): Promise<CommentsResult> {
  const locale = await getLocale();
  if (!Number.isSafeInteger(reviewId) || reviewId <= 0) return { comments: [], error: t(locale, "commentFailed") };
  try {
    return { comments: await getComments(reviewId) };
  } catch (error) {
    console.error("Chargement des commentaires impossible :", error);
    return { comments: [], error: t(locale, "commentFailed") };
  }
}

// La base refuse au-delà de 20 commentaires ou messages par minute (fichier 10).
const tooFast = (error: { message?: string } | null) => Boolean(error?.message?.includes("trop_vite"));

// Copie des infos d'un album, relues chez Deezer plutôt que reçues du navigateur.
async function albumRef(albumId: number) {
  const album = await getAlbum(albumId);
  if (!album) return null;
  return { album_id: album.id, album_title: album.title, artist_name: album.artist, cover_url: album.coverSmall };
}

// ---- J'aime ----

export async function toggleLike(reviewId: number, like: boolean) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  if (like) {
    await supabase.from("review_likes").insert({ review_id: reviewId, user_id: me.id });
    notifyLater(supabase, async () => [await reviewOwner(supabase, reviewId)]);
  } else await supabase.from("review_likes").delete().eq("review_id", reviewId).eq("user_id", me.id);
  revalidatePath("/", "layout");
}

// ---- Avis enregistrés ----

export async function toggleSavedReview(reviewId: number, save: boolean): Promise<{ saved?: boolean; error?: string }> {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  if (!me) return { error: t(locale, "loginRequired") };
  if (!Number.isSafeInteger(reviewId) || reviewId <= 0) return { error: t(locale, "saveReviewFailed") };
  const supabase = await createClient();
  if (save) {
    const { error } = await supabase.from("saved_reviews").insert({ review_id: reviewId, user_id: me.id });
    if (error && error.code !== "23505") {
      if (error.code === "42P01" || error.code === "PGRST205") {
        return { error: t(locale, "savedReviewsUnavailable") };
      }
      console.error("Enregistrement d'un avis impossible :", error);
      return { error: t(locale, "saveReviewFailed") };
    }
  } else {
    const { error } = await supabase.from("saved_reviews").delete().eq("review_id", reviewId).eq("user_id", me.id);
    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") {
        return { error: t(locale, "savedReviewsUnavailable") };
      }
      console.error("Suppression d'un avis enregistré impossible :", error);
      return { error: t(locale, "saveReviewFailed") };
    }
  }
  revalidatePath("/", "layout");
  revalidatePath("/enregistres");
  return { saved: save };
}

// ---- Réactions en emoji ----

export async function toggleReaction(reviewId: number, emoji: string, on: boolean) {
  const me = await getCurrentProfile();
  if (!me || !(EMOJIS as readonly string[]).includes(emoji)) return;
  const supabase = await createClient();
  if (on) {
    await supabase.from("review_reactions").insert({ review_id: reviewId, user_id: me.id, emoji });
    notifyLater(supabase, async () => [await reviewOwner(supabase, reviewId)]);
  } else
    await supabase.from("review_reactions").delete().eq("review_id", reviewId).eq("user_id", me.id).eq("emoji", emoji);
  revalidatePath("/", "layout");
}

// ---- Signalements ----

const REASONS = ["spam", "mechant", "hors-sujet", "autre"];

export async function reportReview(reviewId: number, reason: string): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  if (!REASONS.includes(reason)) return { error: "Choisis une raison." };
  if (!validId(reviewId)) return { error: FAILED };
  const supabase = await createClient();
  const { error } = await supabase
    .from("reports")
    .insert({ review_id: reviewId, user_id: me.id, reason });
  // 23505 : déjà signalé par ce membre, on le remercie quand même.
  if (error && error.code !== "23505") return { error: FAILED };
  return { done: true };
}

// ---- Menu « ⋯ » d'une publication ----

const validId = (id: number) => Number.isSafeInteger(id) && id > 0;

// Cette publication ne sera plus proposée dans les fils de ce membre. « leave » : on était
// sur la page de la publication, qui n'est plus visible pour lui, donc retour à l'accueil.
export async function hideReview(reviewId: number, leave = false): Promise<{ error?: string }> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  if (!validId(reviewId)) return { error: FAILED };
  const supabase = await createClient();
  const { error } = await supabase
    .from("hidden_reviews")
    .insert({ review_id: reviewId, user_id: me.id });
  if (error && error.code !== "23505") {
    if (error.code === "42P01" || error.code === "PGRST205") {
      return { error: "Cette option sera disponible après l'installation de la mise à jour Supabase." };
    }
    console.error("Masquage d'une publication impossible :", error);
    return { error: FAILED };
  }
  revalidatePath("/", "layout");
  if (leave) redirect("/");
  return {};
}

export async function unfollowAuthor(userId: string): Promise<{ error?: string }> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  const supabase = await createClient();
  const { error } = await supabase.from("follows").delete().eq("follower_id", me.id).eq("following_id", userId);
  if (error) return { error: FAILED };
  revalidatePath("/", "layout");
  return {};
}

export type AccountInfo = { bio: string; createdAt: string; reviews: number; followers: number };

// « À propos de ce compte » : seulement des informations déjà publiques sur le profil.
export async function getAccountInfo(userId: string): Promise<AccountInfo | null> {
  const supabase = await createClient();
  const [profile, reviews, followers] = await Promise.all([
    supabase.from("profiles").select("bio, created_at").eq("id", userId).maybeSingle(),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", userId),
  ]);
  if (!profile.data || reviews.error || followers.error) return null;
  return {
    bio: profile.data.bio ?? "",
    createdAt: profile.data.created_at,
    reviews: reviews.count ?? 0,
    followers: followers.count ?? 0,
  };
}

// Modifie la note, le coup de cœur et le texte. La date ne change pas : corriger une faute
// ne remonte pas la publication en haut du fil.
export async function updateReviewFromCard(
  reviewId: number,
  { rating, heart, body }: { rating: number; heart: boolean; body: string },
): Promise<{ error?: string }> {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  if (!me) return { error: t(locale, "loginRequired") };
  const text = String(body).trim();
  if (!validId(reviewId) || !Number.isInteger(rating) || rating < 1 || rating > 5 || text.length > 2000) {
    return { error: t(locale, "updatePublicationFailed") };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .update({ rating, heart: Boolean(heart), body: text })
    .eq("id", reviewId)
    .eq("user_id", me.id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: t(locale, "updatePublicationFailed") };
  revalidatePath("/", "layout");
  return {};
}

// Ferme ou rouvre les commentaires (fichier 20). La base refuse elle-même les commentaires fermés.
export async function setCommentsOff(reviewId: number, off: boolean): Promise<{ error?: string }> {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  if (!me) return { error: t(locale, "loginRequired") };
  if (!validId(reviewId)) return { error: t(locale, "updatePublicationFailed") };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .update({ comments_off: Boolean(off) })
    .eq("id", reviewId)
    .eq("user_id", me.id)
    .select("id")
    .maybeSingle();
  if (error?.code === "42703" || error?.code === "PGRST204") {
    return { error: "Il manque une mise à jour de la base (fichier 20 à exécuter dans Supabase)." };
  }
  if (error || !data) return { error: t(locale, "updatePublicationFailed") };
  revalidatePath("/", "layout");
  return {};
}

// ---- Commentaires ----

export async function addComment(_prev: FormState, formData: FormData): Promise<FormState> {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  if (!me) return { error: t(locale, "loginRequired") };
  const reviewId = Number(formData.get("review_id"));
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return { error: t(locale, "commentEmpty") };
  if (body.length > 500) return { error: t(locale, "commentTooLong") };
  const parentId = Number(formData.get("parent_id")) || null;
  const supabase = await createClient();
  // parent_id n'est envoyé que pour une réponse : sans le fichier 05, les commentaires simples marchent toujours.
  const { error } = await supabase
    .from("review_comments")
    .insert({ review_id: reviewId, user_id: me.id, body, ...(parentId ? { parent_id: parentId } : {}) });
  if (error) {
    if (tooFast(error)) return { error: t(locale, "commentTooFast") };
    // 42501 : refusé par les règles de la base, donc commentaires fermés.
    if (error.code === "42501") return { error: t(locale, "commentsClosed") };
    if (parentId) return { error: t(locale, "commentRepliesDisabled") };
    return { error: t(locale, "commentFailed") };
  }
  // Prévenir l'auteur de l'avis, celui à qui on répond, et les @pseudos mentionnés.
  notifyLater(supabase, async () => {
    const names = [...new Set([...body.matchAll(/@([a-z0-9_.]{3,20})/gi)].map((m) => m[1].toLowerCase()))].slice(0, 5);
    const [owner, parent, mentioned, mentionedAliases] = await Promise.all([
      reviewOwner(supabase, reviewId),
      parentId
        ? supabase.from("review_comments").select("user_id").eq("id", parentId).maybeSingle()
        : Promise.resolve({ data: null }),
      names.length ? supabase.from("profiles").select("id").in("username", names) : Promise.resolve({ data: [] }),
      names.length
        ? supabase.from("profile_username_aliases").select("profile_id").in("username", names)
        : Promise.resolve({ data: [] }),
    ]);
    return [
      owner,
      (parent.data as { user_id?: string } | null)?.user_id,
      ...((mentioned.data ?? []) as { id: string }[]).map((p) => p.id),
      ...((mentionedAliases.data ?? []) as { profile_id: string }[]).map((p) => p.profile_id),
    ];
  });
  revalidatePath("/", "layout");
  return { done: true };
}

export async function deleteComment(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  await supabase
    .from("review_comments")
    .delete()
    .eq("id", Number(formData.get("comment_id")))
    .eq("user_id", me.id);
  revalidatePath("/", "layout");
}

export async function deleteReviewFromCard(reviewId: number, leave = false): Promise<{ error?: string }> {
  const [me, locale] = await Promise.all([getCurrentProfile(), getLocale()]);
  if (!me) return { error: t(locale, "loginRequired") };
  if (!Number.isSafeInteger(reviewId) || reviewId <= 0) {
    return { error: t(locale, "deletePublicationFailed") };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .delete()
    .eq("id", reviewId)
    .eq("user_id", me.id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { error: t(locale, "deletePublicationFailed") };

  revalidatePath("/", "layout");
  revalidatePath(`/avis/${reviewId}`);
  if (leave) redirect("/");
  return {};
}

export async function toggleCommentLike(
  commentId: number,
  like: boolean,
  fallbackCount: number,
): Promise<{ liked: boolean; likes: number; error?: string }> {
  const me = await getCurrentProfile();
  const locale = await getLocale();
  const safeFallbackCount = Number.isSafeInteger(fallbackCount) && fallbackCount >= 0 ? fallbackCount : 0;
  if (!me) return { liked: !like, likes: safeFallbackCount, error: t(locale, "loginRequired") };
  if (!Number.isSafeInteger(commentId) || commentId <= 0 || !Number.isSafeInteger(fallbackCount) || fallbackCount < 0) {
    return { liked: !like, likes: safeFallbackCount, error: t(locale, "commentLikeFailed") };
  }

  const supabase = await createClient();
  if (like) {
    const { error } = await supabase.from("comment_likes").insert({ comment_id: commentId, user_id: me.id });
    if (error && error.code !== "23505") {
      console.error("J'aime du commentaire impossible :", error);
      return { liked: false, likes: safeFallbackCount, error: t(locale, "commentLikeFailed") };
    }
  } else {
    const { error } = await supabase.from("comment_likes").delete().eq("comment_id", commentId).eq("user_id", me.id);
    if (error) {
      console.error("Retrait du j'aime du commentaire impossible :", error);
      return { liked: true, likes: safeFallbackCount, error: t(locale, "commentLikeFailed") };
    }
  }

  const { count, error: countError } = await supabase
    .from("comment_likes")
    .select("comment_id", { count: "exact", head: true })
    .eq("comment_id", commentId);
  if (countError) {
    console.error("Comptage des j'aime du commentaire impossible :", countError);
    return { liked: like, likes: fallbackCount };
  }

  revalidatePath("/", "layout");
  return { liked: like, likes: count ?? fallbackCount };
}

// ---- Abonnements ----

export async function toggleFollow(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) return;
  const target = String(formData.get("user_id"));
  if (target === me.id) return;
  const supabase = await createClient();
  if (formData.get("follow") === "1") {
    await supabase.from("follows").insert({ follower_id: me.id, following_id: target });
    notifyLater(supabase, async () => [target]);
  } else {
    await supabase.from("follows").delete().eq("follower_id", me.id).eq("following_id", target);
  }
  revalidatePath("/", "layout");
}

// ---- Favoris ----

export async function addFavorite(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  const supabase = await createClient();
  const { data: current } = await supabase.from("favorites").select("position, album_id").eq("user_id", me.id);
  const taken = (current ?? []).map((f) => f.position);
  const albumId = Number(formData.get("album_id"));
  if ((current ?? []).some((f) => f.album_id === albumId)) return { error: "Cet album est déjà dans tes favoris." };
  const position = [1, 2, 3, 4].find((p) => !taken.includes(p));
  if (!position) return { error: "Tu as déjà 4 favoris. Retire-en un depuis ton profil." };
  const album = await albumRef(albumId);
  if (!album) return { error: FAILED };
  const { error } = await supabase.from("favorites").insert({ user_id: me.id, position, ...album });
  if (error) return { error: FAILED };
  revalidatePath("/", "layout");
  return { done: true };
}

export async function removeFavorite(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  await supabase
    .from("favorites")
    .delete()
    .eq("user_id", me.id)
    .eq("position", Number(formData.get("position")));
  revalidatePath("/", "layout");
}

// ---- Listes ----

export async function createList(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!title || title.length > 80) return { error: "Le titre doit faire 1 à 80 caractères." };
  if (description.length > 300) return { error: "La description est trop longue (300 caractères max)." };
  const supabase = await createClient();
  const { error } = await supabase.from("lists").insert({ user_id: me.id, title, description });
  if (error) return { error: FAILED };
  revalidatePath("/", "layout");
  return { done: true };
}

export async function deleteList(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  await supabase
    .from("lists")
    .delete()
    .eq("id", Number(formData.get("list_id")))
    .eq("user_id", me.id);
  revalidatePath("/", "layout");
  redirect(`/profil/${me.username}`);
}

export async function addToList(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  const listId = Number(formData.get("list_id"));
  if (!listId) return { error: "Choisis une liste." };
  const album = await albumRef(Number(formData.get("album_id")));
  if (!album) return { error: FAILED };
  const supabase = await createClient();
  // La sécurité de la base refuse si la liste n'est pas à ce membre.
  const { error } = await supabase.from("list_items").insert({ list_id: listId, ...album });
  if (error) return { error: error.code === "23505" ? "Cet album est déjà dans cette liste." : FAILED };
  revalidatePath("/", "layout");
  return { done: true };
}

export async function removeFromList(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  await supabase
    .from("list_items")
    .delete()
    .eq("list_id", Number(formData.get("list_id")))
    .eq("album_id", Number(formData.get("album_id")));
  revalidatePath("/", "layout");
}

// ---- Messages privés et recommandations ----

export async function sendMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  const friend = await getProfileByUsername(String(formData.get("to") ?? ""));
  if (!friend || friend.id === me.id) return { error: "Choisis un ami." };
  if (!(await areFriends(me.id, friend.id))) {
    return { error: "Vous devez vous suivre tous les deux pour vous écrire." };
  }
  const body = String(formData.get("body") ?? "").trim();
  if (body.length > 1000) return { error: "Ton message est trop long (1000 caractères max)." };
  const albumId = Number(formData.get("album_id")) || null;
  const album = albumId ? await albumRef(albumId) : null;
  if (albumId && !album) return { error: FAILED };
  if (!body && !album) return { error: "Écris quelque chose avant d'envoyer." };
  const supabase = await createClient();
  const { data: blocked } = await supabase.rpc("is_blocked", { a: me.id, b: friend.id });
  if (blocked === true) return { error: "Tu ne peux pas écrire à ce membre." };
  const { error } = await supabase
    .from("messages")
    .insert({ sender_id: me.id, recipient_id: friend.id, body, ...(album ?? {}) });
  if (error) return { error: tooFast(error) ? TOO_FAST : FAILED };
  notifyLater(supabase, async () => [friend.id]);
  revalidatePath("/", "layout");
  return { done: true };
}

export async function markThreadRead(friendId: string) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", me.id)
    .eq("sender_id", friendId)
    .is("read_at", null);
  revalidatePath("/", "layout");
}

// Règle de sécurité « fichier 13 » : on ne supprime que ses propres messages envoyés,
// et ils disparaissent pour les deux personnes (comme sur WhatsApp).
export async function deleteMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  const messageId = Number(formData.get("message_id"));
  if (!Number.isSafeInteger(messageId) || messageId < 1) return { error: "Message introuvable." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq("sender_id", me.id)
    .select("id");
  if (error) return { error: "La suppression a échoué. Vérifie que le fichier 13 a été exécuté dans Supabase." };
  if (!data?.length) return { error: "Message introuvable ou tu n'as pas le droit de le supprimer." };
  revalidatePath("/", "layout");
  return { done: true };
}

// Vider toute une conversation, des deux côtés (bouton « Supprimer la conversation »).
// « me » : elle ne disparaît que chez moi (fichier 21). « both » : chez les deux (fichier 13).
export async function deleteConversation(friendId: string, scope: "me" | "both"): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  if (!friendId || friendId === me.id) return { error: "Choisis une conversation." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(scope === "both" ? "delete_thread" : "clear_conversation", { friend: friendId });
  if (error || !data) {
    const missing = error?.code === "PGRST202" || error?.code === "42883";
    if (missing) {
      return { error: `Pas encore disponible (fichier ${scope === "both" ? "13" : "21"} à exécuter dans Supabase).` };
    }
    console.error("Suppression d'une conversation impossible :", error);
    return { error: FAILED };
  }
  revalidatePath("/", "layout");
  return { done: true };
}

// Coupe ou réactive les notifications des messages d'un ami sur le téléphone.
export async function muteConversation(friendId: string, muted: boolean): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  if (!friendId || friendId === me.id) return { error: "Choisis une conversation." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("conversation_settings")
    .upsert({ user_id: me.id, friend_id: friendId, muted: Boolean(muted) }, { onConflict: "user_id,friend_id" });
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") {
      return { error: "Pas encore disponible (fichier 21 à exécuter dans Supabase)." };
    }
    console.error("Réglage des notifications impossible :", error);
    return { error: FAILED };
  }
  revalidatePath("/messages", "layout");
  return { done: true };
}

// ---- Notifications ----

export async function markNotificationsRead() {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", me.id)
    .is("read_at", null);
  revalidatePath("/", "layout");
}

export async function deleteNotification(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  const notificationId = Number(formData.get("notification_id"));
  if (!Number.isSafeInteger(notificationId) || notificationId < 1) return { error: "Notification introuvable." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .delete()
    .eq("id", notificationId)
    .eq("user_id", me.id)
    .select("id");
  if (error) return { error: "La suppression a échoué. Vérifie que le fichier 13 a été exécuté dans Supabase." };
  if (!data?.length) return { error: "Notification introuvable ou tu n'as pas le droit de la supprimer." };
  revalidatePath("/", "layout");
  return { done: true };
}

// ---- Pépite de la semaine ----

export async function voteWeekly(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) return;
  const supabase = await createClient();
  if (formData.get("remove") === "1") {
    await supabase.from("weekly_votes").delete().eq("user_id", me.id).eq("week", weekStart());
  } else {
    const album = await albumRef(Number(formData.get("album_id")));
    if (!album) return;
    // La semaine est remplie par la base (lundi en cours).
    await supabase.from("weekly_votes").upsert({ user_id: me.id, ...album }, { onConflict: "user_id,week" });
  }
  revalidatePath("/", "layout");
}

// ---- Bloquer un membre ----

// Bloquer : on ne voit plus ses avis, commentaires et notifications, on ne peut plus
// s'écrire, et les abonnements entre vous deux sont retirés.
export async function toggleBlock(formData: FormData) {
  const me = await getCurrentProfile();
  if (!me) return;
  const target = String(formData.get("user_id"));
  if (!target || target === me.id) return;
  const supabase = await createClient();
  if (formData.get("block") === "1") {
    await supabase.from("blocks").insert({ blocker_id: me.id, blocked_id: target });
  } else {
    await supabase.from("blocks").delete().eq("blocker_id", me.id).eq("blocked_id", target);
  }
  revalidatePath("/", "layout");
}

// Bloquer depuis la liste des messages, avec un retour en cas d'échec.
export async function blockMember(userId: string): Promise<FormState> {
  const me = await getCurrentProfile();
  if (!me) return { error: LOGIN };
  if (!userId || userId === me.id) return { error: FAILED };
  const supabase = await createClient();
  const { error } = await supabase.from("blocks").insert({ blocker_id: me.id, blocked_id: userId });
  // 23505 : ce membre était déjà bloqué.
  if (error && error.code !== "23505") {
    console.error("Blocage impossible :", error);
    return { error: FAILED };
  }
  revalidatePath("/", "layout");
  return { done: true };
}
