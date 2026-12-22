import { getConversations, getCurrentProfile, getFriends } from "@/lib/data";
import InboxList from "./InboxList";

// Deux colonnes sur ordinateur : la liste reste affichée à côté de la conversation.
export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentProfile();
  // Sans compte, chaque page renvoie vers la connexion.
  if (!me) return children;
  const [conversations, friends] = await Promise.all([getConversations(me.id), getFriends(me.id)]);
  const talking = new Set(conversations.map((c) => c.friend.id));

  return (
    <div className="inbox">
      <InboxList meId={me.id} conversations={conversations} others={friends.filter((f) => !talking.has(f.id))} />
      <div className="inbox-main">{children}</div>
    </div>
  );
}
