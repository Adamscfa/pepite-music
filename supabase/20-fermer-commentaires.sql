-- Fermer ou rouvrir les commentaires de ses publications.
-- À exécuter dans Supabase > SQL Editor, puis cliquer sur Run.

alter table public.reviews
  add column if not exists comments_off boolean not null default false;

-- Règle qui s'ajoute à « Chacun commente » : quand les commentaires sont fermés,
-- seul le propriétaire de la publication peut encore écrire dessous.
drop policy if exists "Commentaires fermés par le propriétaire" on public.review_comments;
create policy "Commentaires fermés par le propriétaire"
  on public.review_comments
  as restrictive
  for insert
  with check (
    not exists (
      select 1
      from public.reviews r
      where r.id = review_comments.review_id
        and r.comments_off
        and r.user_id <> (select auth.uid())
    )
  );

-- Prévient tout de suite l'API de Supabase qu'une colonne a été ajoutée.
notify pgrst, 'reload schema';
