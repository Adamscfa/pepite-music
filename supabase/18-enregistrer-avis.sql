-- Pépite : enregistrer les avis pour les retrouver dans le menu « Enregistrés ».

create table if not exists public.saved_reviews (
  user_id uuid not null references public.profiles (id) on delete cascade,
  review_id bigint not null references public.reviews (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, review_id)
);

create index if not exists saved_reviews_user_created_idx
  on public.saved_reviews (user_id, created_at desc);

alter table public.saved_reviews enable row level security;

drop policy if exists "Chacun voit ses avis enregistrés" on public.saved_reviews;
create policy "Chacun voit ses avis enregistrés" on public.saved_reviews
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Chacun enregistre ses avis" on public.saved_reviews;
create policy "Chacun enregistre ses avis" on public.saved_reviews
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Chacun retire ses avis enregistrés" on public.saved_reviews;
create policy "Chacun retire ses avis enregistrés" on public.saved_reviews
  for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.saved_reviews to authenticated;
