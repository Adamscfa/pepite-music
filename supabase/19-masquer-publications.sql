-- Publications masquées individuellement dans les fils du membre.
-- À exécuter dans Supabase > SQL Editor, puis cliquer sur Run.

create table if not exists public.hidden_reviews (
  review_id bigint not null references public.reviews (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

alter table public.hidden_reviews enable row level security;

drop policy if exists "Chacun masque ses publications" on public.hidden_reviews;
create policy "Chacun masque ses publications"
  on public.hidden_reviews
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
