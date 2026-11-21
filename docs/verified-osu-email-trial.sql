alter table public.student_memberships
 add column osu_email_verified boolean not null default false,
 add column osu_trial_started_at timestamptz,
 add column osu_trial_expires_at timestamptz;
alter table public.student_profiles alter column university set default '';
alter table public.student_profiles alter column location set default '';
create function public.sync_osu_email_benefits()
returns trigger language plpgsql security definer set search_path='' as $$
declare eligible boolean;
begin
 eligible := new.email_confirmed_at is not null
   and lower(split_part(coalesce(new.email,''),'@',2)) in ('osu.edu','buckeyemail.osu.edu');
 update public.student_memberships
 set osu_email_verified=eligible,
     osu_trial_started_at=case when eligible then coalesce(osu_trial_started_at,now()) else osu_trial_started_at end,
     osu_trial_expires_at=case when eligible then coalesce(osu_trial_expires_at,now()+interval '14 days') else osu_trial_expires_at end,
     updated_at=now()
 where user_id=new.id;
 return new;
end; $$;
revoke all on function public.sync_osu_email_benefits() from public,anon,authenticated;
create trigger z_student_osu_email_benefits after insert or update of email,email_confirmed_at
 on auth.users for each row execute function public.sync_osu_email_benefits();
update public.student_memberships m
set osu_email_verified=true,
 osu_trial_started_at=coalesce(m.osu_trial_started_at,now()),
 osu_trial_expires_at=coalesce(m.osu_trial_expires_at,now()+interval '14 days')
from auth.users u where u.id=m.user_id and u.email_confirmed_at is not null
 and lower(split_part(coalesce(u.email,''),'@',2)) in ('osu.edu','buckeyemail.osu.edu');
drop policy "Subscribers may post" on public.student_posts;
create policy "Subscribers may post" on public.student_posts for insert to authenticated
with check ((select auth.uid())=user_id and exists(
 select 1 from public.student_memberships m where m.user_id=(select auth.uid())
 and ((m.tier='student_plus' and m.billing_status='active' and m.paid_until>now())
 or (m.osu_email_verified and m.osu_trial_expires_at>now()))
));
revoke insert,update,delete on public.student_memberships from anon,authenticated;
