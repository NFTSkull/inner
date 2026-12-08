-- Private course media and staff preview.
create policy innerflow_course_admin_preview on public.innerflow_course_lessons for select to authenticated using (exists(select 1 from public.innerflow_course_admins where user_id=(select auth.uid())));
insert into storage.buckets(id,name,public) values('innerflow-course-media','innerflow-course-media',false) on conflict(id) do nothing;
create policy innerflow_course_media_read on storage.objects for select to authenticated using (
 bucket_id='innerflow-course-media' and exists(select 1 from public.innerflow_course_lessons l where l.media_path=storage.objects.name)
);
insert into public.innerflow_course_admins(user_id)
select id from auth.users where lower(email)='analu@innerflow.mx' and email_confirmed_at is not null
on conflict do nothing;
