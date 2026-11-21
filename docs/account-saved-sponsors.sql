create table public.saved_sponsors (
 user_id uuid not null references auth.users(id) on delete cascade,
 sponsor_id text not null check (sponsor_id ~ '^sponsor-[1-9][0-9]*$' and length(sponsor_id) <= 64),
 created_at timestamptz not null default now(),
 primary key (user_id, sponsor_id)
);
alter table public.saved_sponsors enable row level security;
revoke all on public.saved_sponsors from anon, authenticated;
grant select, insert, delete on public.saved_sponsors to authenticated;
create policy "Read own saved sponsors" on public.saved_sponsors for select to authenticated using ((select auth.uid()) = user_id);
create policy "Save own sponsors" on public.saved_sponsors for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Remove own saved sponsors" on public.saved_sponsors for delete to authenticated using ((select auth.uid()) = user_id);
