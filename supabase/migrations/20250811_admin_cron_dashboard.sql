-- Admin Cron Dashboard RPCs
-- Safe SECURITY DEFINER RPCs with owner checks

-- Helper: detect service role (for server calls, not browser)
create or replace function public.is_service_role()
returns boolean language sql immutable as $$
  select coalesce((current_setting('request.jwt.claims', true)::jsonb->>'role')='service_role', false);
$$;

-- Helper: ensure only the owner can use admin RPCs
create or replace function public.is_owner()
returns boolean
language plpgsql
stable
as $$
declare v_email text; v_uid uuid;
begin
  v_uid := auth.uid();
  v_email := (current_setting('request.jwt.claims', true)::jsonb->>'email');
  -- Replace with your real owner uid/email in production:
  if v_uid::text = current_setting('app.owner_uid', true) then return true; end if;
  if v_email = current_setting('app.owner_email', true) then return true; end if;
  return false;
end;
$$;

-- Admin: list cron jobs
create or replace function public.cron_list_jobs()
returns table(
  jobid int,
  schedule text,
  command text,
  nodename text,
  nodeport int,
  database text,
  username text,
  active boolean
)
language plpgsql
security definer
set search_path = public, cron
as $$
begin
  if not is_owner() then
    raise exception 'Forbidden';
  end if;
  return query
    select j.jobid, j.schedule, j.command, j.nodename, j.nodeport, j.database, j.username, j.active
    from cron.job j
    order by j.jobid;
end;
$$;

-- Admin: recent runs per job
create or replace function public.cron_job_last_runs(p_jobid int, p_limit int default 20)
returns table(
  runid bigint,
  jobid int,
  status text,
  return_message text,
  started_at timestamp with time zone,
  finished_at timestamp with time zone
)
language plpgsql
security definer
set search_path = public, cron
as $$
begin
  if not is_owner() then
    raise exception 'Forbidden';
  end if;
  return query
    select r.runid, r.jobid, r.status, r.return_message, r.start_time, r.end_time
    from cron.job_run_details r
    where r.jobid = p_jobid
    order by r.start_time desc
    limit p_limit;
end;
$$;

-- Admin: update schedule / active
create or replace function public.cron_update_job(p_jobid int, p_schedule text, p_active boolean)
returns void
language plpgsql
security definer
set search_path = public, cron
as $$
begin
  if not is_owner() then
    raise exception 'Forbidden';
  end if;
  perform cron.alter_job(p_jobid, schedule => p_schedule, active => p_active);
end;
$$;

-- Admin: run edge function now (by name) – optional convenience
-- Requires 'invoke' permissions set in API settings; used to trigger things like 'cron-youtube-scan'.
create or replace function public.invoke_edge_function_now(p_function text)
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_owner() then
    raise exception 'Forbidden';
  end if;
  -- No-op in SQL itself; front-end will call supabase.functions.invoke(p_function).
  return json_build_object('accepted', true, 'function', p_function);
end;
$$;

grant execute on function public.cron_list_jobs() to authenticated;
grant execute on function public.cron_job_last_runs(int, int) to authenticated;
grant execute on function public.cron_update_job(int, text, boolean) to authenticated;
grant execute on function public.invoke_edge_function_now(text) to authenticated;
