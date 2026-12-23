"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import ReadTicks from "@/components/ReadTicks";
import type { Author, Conversation } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import ConversationMenu from "./ConversationMenu";

// Liste des conversations. Sur ordinateur elle reste à gauche de la conversation ouverte ;
// sur téléphone elle occupe l'écran, puis laisse la place à la conversation (classe « open »).
export default function InboxList({
  meId,
  conversations,
  others,
}: {
  meId: string;
  conversations: Conversation[];
  others: (Author & { id: string })[];
}) {
  const segment = useSelectedLayoutSegment();
  const open = segment ? decodeURIComponent(segment).toLowerCase() : null;
  const current = (username: string) => (open === username.toLowerCase() ? ("page" as const) : undefined);

  return (
    <section className={open ? "inbox-list open" : "inbox-list"} aria-label="Conversations">
      <h1>Messages</h1>

      {conversations.map((c) => {
        const mine = c.last.sender_id === meId;
        return (
          <div key={c.friend.id} className={c.unread ? "inbox-row unread" : "inbox-row"}>
            <Link href={`/messages/${c.friend.username}`} className="inbox-link" aria-current={current(c.friend.username)}>
              <Avatar user={c.friend} />
              <span className="inbox-text">
                <b>{c.friend.display_name}</b>
                <small>
                  {mine && <ReadTicks read={Boolean(c.last.read_at)} />}
                  {mine ? "Toi : " : ""}
                  {c.last.album_title ? `Album : ${c.last.album_title}` : c.last.body.slice(0, 80)}
                </small>
              </span>
              <span className="inbox-side">
                <small suppressHydrationWarning>{timeAgo(c.last.created_at)}</small>
                {(c.muted || c.unread > 0) && (
                  <span className="inbox-state">
                    {c.muted && (
                      <span className="inbox-muted" role="img" aria-label="Notifications coupées" title="Notifications coupées">
                        <Icon name="bellOff" size={15} />
                      </span>
                    )}
                    {c.unread > 0 && (
                      <i className="inbox-count" aria-label={`${c.unread} non lu${c.unread > 1 ? "s" : ""}`}>
                        {c.unread}
                      </i>
                    )}
                  </span>
                )}
              </span>
            </Link>
            <ConversationMenu friend={c.friend} muted={c.muted} open={Boolean(current(c.friend.username))} />
          </div>
        );
      })}

      {others.length > 0 && (
        <>
          <h2>{conversations.length ? "Écrire à un autre ami" : "Écrire à un ami"}</h2>
          {others.map((f) => (
            <div key={f.id} className="inbox-row">
              <Link href={`/messages/${f.username}`} className="inbox-link" aria-current={current(f.username)}>
                <Avatar user={f} />
                <span className="inbox-text">
                  <b>{f.display_name}</b>
                </span>
                <Icon name="pen" size={18} />
              </Link>
            </div>
          ))}
        </>
      )}

      <p className="inbox-note">
        {conversations.length || others.length
          ? "Vous pouvez vous écrire seulement si vous êtes abonnés l’un à l’autre."
          : "Pour écrire à un membre, vous devez vous suivre tous les deux. Abonne-toi à des membres depuis leur profil !"}
      </p>
    </section>
  );
}
