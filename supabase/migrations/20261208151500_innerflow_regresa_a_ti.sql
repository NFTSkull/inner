-- Regresa a ti. Isolated course data, no changes to survey or commerce.
create table public.innerflow_course_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.innerflow_course_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (char_length(email) between 3 and 254),
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  completed_days integer not null default 0 check (completed_days between 0 and 10),
  joined_at timestamptz not null default now()
);
create table public.innerflow_course_lessons (
  day integer primary key check (day between 0 and 11),
  title text not null,
  content jsonb not null check (jsonb_typeof(content)='object'),
  media_path text
);
alter table public.innerflow_course_admins enable row level security;
alter table public.innerflow_course_members enable row level security;
alter table public.innerflow_course_lessons enable row level security;
revoke all on public.innerflow_course_admins,public.innerflow_course_members,public.innerflow_course_lessons from public,anon,authenticated;
grant select on public.innerflow_course_admins,public.innerflow_course_members,public.innerflow_course_lessons to authenticated;
grant insert (user_id,email) on public.innerflow_course_members to authenticated;
grant update (status,completed_days) on public.innerflow_course_members to authenticated;
create policy innerflow_course_admin_self on public.innerflow_course_admins for select to authenticated using (user_id=(select auth.uid()));
create policy innerflow_course_member_read on public.innerflow_course_members for select to authenticated using (user_id=(select auth.uid()) or exists(select 1 from public.innerflow_course_admins where user_id=(select auth.uid())));
create policy innerflow_course_member_register on public.innerflow_course_members for insert to authenticated with check (user_id=(select auth.uid()) and email=(select auth.jwt()->>'email') and status='pending' and completed_days=0);
create policy innerflow_course_member_update on public.innerflow_course_members for update to authenticated using (user_id=(select auth.uid()) or exists(select 1 from public.innerflow_course_admins where user_id=(select auth.uid()))) with check (user_id=(select auth.uid()) or exists(select 1 from public.innerflow_course_admins where user_id=(select auth.uid())));
create policy innerflow_course_content_read on public.innerflow_course_lessons for select to authenticated using (
exists(select 1 from public.innerflow_course_members m where m.user_id=(select auth.uid()) and m.status='active' and day<=m.completed_days+1)
);
create function public.innerflow_course_guard_member() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.user_id<>old.user_id or new.email<>old.email or new.joined_at<>old.joined_at then raise exception 'Immutable enrollment' using errcode='23514'; end if;
 if new.status is distinct from old.status then
  if not exists(select 1 from public.innerflow_course_admins a where a.user_id=(select auth.uid())) or new.completed_days<>old.completed_days then raise exception 'Only course admin may change access' using errcode='42501'; end if;
 elsif new.completed_days<>old.completed_days then
  if old.user_id is distinct from (select auth.uid()) or old.status<>'active' or new.completed_days<>old.completed_days+1 then raise exception 'Complete days sequentially' using errcode='23514'; end if;
 end if;
 return new;
end $$;
revoke all on function public.innerflow_course_guard_member() from public,anon,authenticated;
create trigger innerflow_course_guard_member before update on public.innerflow_course_members for each row execute function public.innerflow_course_guard_member();
