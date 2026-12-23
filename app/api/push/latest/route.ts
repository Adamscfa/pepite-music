import { getCurrentProfile, getMutedIds, getNotifications } from "@/lib/data";
import { describe } from "@/lib/notification-text";
import { createClient } from "@/lib/supabase/server";

type UnreadMessage = {
  body: string;
  album_title: string | null;
  created_at: string;
  sender: { username: string; display_name: string };
};

const preview = (m: UnreadMessage) => (m.album_title ? `💿 t'a recommandé ${m.album_title}` : m.body.slice(0, 140));

// Les 5 conversations les plus récentes, avec au plus 7 messages chacune, du plus ancien au plus récent.
function byConversation(messages: UnreadMessage[]) {
  const bySender = new Map<string, UnreadMessage[]>();
  for (const m of messages) bySender.set(m.sender.username, [...(bySender.get(m.sender.username) ?? []), m]);
  return [...bySender].slice(0, 5).map(([username, list]) => ({
    title: list[0].sender.display_name,
    url: `/messages/${username}`,
    tag: `msg-${username}`,
    messages: list
      .slice(0, 7)
      .reverse()
      .map((m) => ({ text: preview(m), at: Date.parse(m.created_at) })),
  }));
}

// Appelé par l'appli (public/sw.js) quand le téléphone reçoit un « réveil » :
// renvoie le texte de la dernière nouveauté non lue (notification ou message).
// L'application Android reçoit en plus « conversations » : tous les derniers messages non lus,
// rangés par personne, pour les afficher ensemble.
export async function GET() {
  const me = await getCurrentProfile();
  const fallback = { title: "Pépite Music", body: "Du nouveau t'attend sur Pépite Music.", url: "/" };
  if (!me) return Response.json(fallback);

  const supabase = await createClient();
  // Une conversation coupée ne doit pas s'afficher, même quand quelqu'un d'autre fait sonner le téléphone.
  const muted = [...(await getMutedIds(me.id))];
  let unread = supabase
    .from("messages")
    .select("*, sender:profiles!messages_sender_id_fkey(username, display_name)")
    .eq("recipient_id", me.id)
    .is("read_at", null);
  if (muted.length) unread = unread.not("sender_id", "in", `(${muted.join(",")})`);
  const [notifications, { data: messages }, { data: news }] = await Promise.all([
    getNotifications(me.id),
    unread
      .order("created_at", { ascending: false })
      .limit(30),
    // Annonce de la semaine (envoyée le lundi et le jeudi), si elle est toute récente.
    supabase
      .from("announcements")
      .select("*")
      .gt("created_at", new Date(Date.now() - 3 * 3600 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  const announcement = news?.[0] as { id: number; title: string; body: string; url: string; created_at: string } | undefined;
  const notif = notifications.find((n) => !n.read_at);
  const unreadMessages = (messages ?? []) as UnreadMessage[];
  const message = unreadMessages[0] as UnreadMessage | undefined;
  const conversations = byConversation(unreadMessages);

  const newest = [message?.created_at, notif?.created_at].filter(Boolean).sort().at(-1) ?? "";
  if (announcement && announcement.created_at >= newest) {
    return Response.json({ title: announcement.title, body: announcement.body, url: announcement.url, tag: `annonce-${announcement.id}`, conversations });
  }

  if (message && (!notif || message.created_at >= notif.created_at)) {
    return Response.json({
      title: message.sender.display_name,
      body: preview(message),
      url: `/messages/${message.sender.username}`,
      tag: `msg-${message.sender.username}`,
      conversations,
    });
  }
  if (notif) {
    const { text, href } = describe(notif);
    return Response.json({ title: "Pépite Music", body: `${notif.actor.display_name} ${text}`, url: href, tag: `notif-${notif.id}`, conversations });
  }
  return Response.json(fallback);
}
