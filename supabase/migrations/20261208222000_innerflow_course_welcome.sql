alter table public.innerflow_course_members add column welcome_completed boolean not null default false;
-- Preserve all established progress.
update public.innerflow_course_members set welcome_completed=true where completed_days>0;
grant update (welcome_completed) on public.innerflow_course_members to authenticated;
alter policy innerflow_course_member_register on public.innerflow_course_members with check (user_id=(select auth.uid()) and email=(select auth.jwt()->>'email') and status='pending' and completed_days=0 and not welcome_completed);
alter policy innerflow_course_content_read on public.innerflow_course_lessons using (
 exists(select 1 from public.innerflow_course_members m where m.user_id=(select auth.uid()) and m.status='active' and (day=0 or (m.welcome_completed and day<=m.completed_days+1)))
);
create or replace function public.innerflow_course_guard_member() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.user_id<>old.user_id or new.email<>old.email or new.joined_at<>old.joined_at then raise exception 'Immutable enrollment' using errcode='23514'; end if;
 if new.status is distinct from old.status then
  if not exists(select 1 from public.innerflow_course_admins a where a.user_id=(select auth.uid())) or new.completed_days<>old.completed_days or new.welcome_completed is distinct from old.welcome_completed then raise exception 'Only course admin may change access' using errcode='42501'; end if;
 elsif new.welcome_completed is distinct from old.welcome_completed then
  if old.user_id is distinct from (select auth.uid()) or old.status<>'active' or old.welcome_completed or not new.welcome_completed or new.completed_days<>old.completed_days then raise exception 'Complete welcome first' using errcode='23514'; end if;
 elsif new.completed_days<>old.completed_days then
  if old.user_id is distinct from (select auth.uid()) or old.status<>'active' or not old.welcome_completed or new.completed_days<>old.completed_days+1 then raise exception 'Complete days sequentially' using errcode='23514'; end if;
 end if;
 return new;
end $$;
revoke all on function public.innerflow_course_guard_member() from public,anon,authenticated;
