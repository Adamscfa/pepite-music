import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Icon from "@/components/Icon";
import { getCurrentProfile } from "@/lib/data";

export const metadata: Metadata = { title: "Messages" };

// La liste est dans layout.tsx. Ici : la colonne de droite quand rien n'est ouvert
// (cachée sur téléphone).
export default async function MessagesPage() {
  const me = await getCurrentProfile();
  if (!me) redirect("/connexion");
  return (
    <div className="inbox-empty">
      <Icon name="mail" size={34} />
      <p>Choisis une conversation pour l&apos;afficher ici.</p>
    </div>
  );
}
