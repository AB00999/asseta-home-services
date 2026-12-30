create schema if not exists private;

revoke all on schema private from public, anon, authenticated;

create table if not exists private.home_service_request_rate_limits (
  client_hash text primary key check (client_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count smallint not null check (request_count > 0),
  updated_at timestamptz not null
);

alter table private.home_service_request_rate_limits enable row level security;
revoke all on table private.home_service_request_rate_limits from public, anon, authenticated;
grant usage on schema private to service_role;
grant select, insert, update, delete on table private.home_service_request_rate_limits to service_role;

create or replace function public.consume_home_service_rate_limit(p_client_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_time_utc timestamptz := pg_catalog.now();
  stored_limit private.home_service_request_rate_limits%rowtype;
  inserted_rows integer;
begin
  if p_client_hash !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  delete from private.home_service_request_rate_limits
  where window_started_at < current_time_utc - interval '24 hours';

  insert into private.home_service_request_rate_limits (
    client_hash,
    window_started_at,
    request_count,
    updated_at
  )
  values (p_client_hash, current_time_utc, 1, current_time_utc)
  on conflict (client_hash) do nothing;

  get diagnostics inserted_rows = row_count;
  if inserted_rows = 1 then
    return true;
  end if;

  select *
  into stored_limit
  from private.home_service_request_rate_limits
  where client_hash = p_client_hash
  for update;

  if not found then
    return false;
  end if;

  if stored_limit.window_started_at <= current_time_utc - interval '15 minutes' then
    update private.home_service_request_rate_limits
    set window_started_at = current_time_utc,
        request_count = 1,
        updated_at = current_time_utc
    where client_hash = p_client_hash;
    return true;
  end if;

  if stored_limit.request_count >= 5 then
    return false;
  end if;

  update private.home_service_request_rate_limits
  set request_count = request_count + 1,
      updated_at = current_time_utc
  where client_hash = p_client_hash;

  return true;
end;
$$;

revoke all on function public.consume_home_service_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_home_service_rate_limit(text) to service_role;
