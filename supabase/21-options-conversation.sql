-- Pépite : menu « ••• » d'une conversation (couper les notifications, supprimer seulement pour moi).
-- À coller dans Supabase > SQL Editor > Run, après 08, 10 et 13.
-- Ce script peut être exécuté plusieurs fois sans rien casser. Il n'efface aucun message.

-- Tout passe ou rien ne passe : en cas d'erreur, la base reste comme avant.
begin;

-- 1. Les réglages de chacun, conversation par conversation.
create table if not exists public.conversation_settings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  muted boolean not null default false,
  -- « Supprimer pour moi » : les messages reçus ou envoyés jusqu'à cette date me sont cachés.
  cleared_at timestamptz,
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.conversation_settings enable row level security;
-- Droits écrits noir sur blanc : sans eux, la règle n° 3 empêcherait de lire les messages.
revoke all on public.conversation_settings from anon;
grant select, insert, update, delete on public.conversation_settings to authenticated;

drop policy if exists "Chacun règle ses conversations" on public.conversation_settings;
create policy "Chacun règle ses conversations"
  on public.conversation_settings
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. Supprimer une conversation seulement pour soi, à l'heure de la base.
create or replace function public.clear_conversation(friend uuid)
returns boolean
language plpgsql
security invoker set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null or friend is null or friend = me then
    return false;
  end if;
  insert into public.conversation_settings (user_id, friend_id, cleared_at)
  values (me, friend, now())
  on conflict (user_id, friend_id) do update set cleared_at = excluded.cleared_at;
  return true;
end;
$$;
revoke execute on function public.clear_conversation(uuid) from anon, public;
grant execute on function public.clear_conversation(uuid) to authenticated;

-- 3. Règle qui s'ajoute à celles déjà en place : je ne vois plus les messages que j'ai supprimés pour moi.
--    L'autre personne garde les siens, et les nouveaux messages s'affichent normalement.
drop policy if exists "Messages supprimés pour soi" on public.messages;
create policy "Messages supprimés pour soi"
  on public.messages
  as restrictive
  for select
  to authenticated
  using (
    not exists (
      select 1
      from public.conversation_settings s
      where s.user_id = (select auth.uid())
        and s.friend_id = case
          when messages.sender_id = (select auth.uid()) then messages.recipient_id
          else messages.sender_id
        end
        and s.cleared_at >= messages.created_at
    )
  );

-- 4. Une conversation coupée ne fait plus sonner le téléphone.
--    Les autres notifications de la même personne (j'aime, commentaire…) passent toujours.
create or replace function public.push_targets(target uuid)
returns table (endpoint text)
language sql stable
security definer set search_path = ''
as $$
  with coupee as (
    select exists (
      select 1 from public.conversation_settings c
      where c.user_id = target and c.friend_id = (select auth.uid()) and c.muted
    ) as oui
  )
  select s.endpoint from public.push_subscriptions s, coupee
  where s.user_id = target
    and (
      exists (select 1 from public.notifications n
              where n.user_id = target and n.actor_id = (select auth.uid())
                and n.created_at > now() - interval '2 minutes'
                and not (coupee.oui and n.kind in ('message', 'recommend')))
      or (not coupee.oui
          and exists (select 1 from public.messages m
                      where m.recipient_id = target and m.sender_id = (select auth.uid())
                        and m.created_at > now() - interval '2 minutes'))
    );
$$;

commit;

-- Prévient tout de suite l'API de Supabase de ces nouveautés.
notify pgrst, 'reload schema';
