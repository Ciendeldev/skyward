-- Skyward: aliases de acceso y límites de intentos.
-- Esquema de Supabase usado por Skyward.
-- RLS/grants/perfiles/limiter verificados remotamente con fixtures y rollback (0 restantes).
-- Futuras instalaciones: confirmar proyecto y ejecutar bajo propietario administrativo.
-- Compatible con esquema-nube.sql: no elimina permisos de otras funciones privadas.
begin;

create schema if not exists skyward_private;
revoke create on schema skyward_private from public, anon, authenticated;

create table if not exists public.skyward_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text collate "C" not null unique
    check (username ~ '^[a-z0-9_]{3,32}$')
);
alter table public.skyward_profiles enable row level security;
revoke all on public.skyward_profiles from public, anon, authenticated, service_role;
grant select on public.skyward_profiles to authenticated, service_role;
drop policy if exists skyward_perfil_propio on public.skyward_profiles;
create policy skyward_perfil_propio on public.skyward_profiles
  for select to authenticated using ((select auth.uid()) = user_id);

-- La función sólo es invocada por el trigger de Auth. La identidad procede de NEW.id,
-- nunca de metadata. Metadata elige un alias público, NO concede ningún permiso.
-- No hay trigger de UPDATE: editar user_metadata no permite renombrar/reservar aliases.
create or replace function skyward_private.crear_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_alias text := lower(btrim(new.raw_user_meta_data ->> 'username') collate "C");
begin
  if jsonb_typeof(new.raw_user_meta_data -> 'username') is distinct from 'string'
      or v_alias is null or v_alias !~ '^[a-z0-9_]{3,32}$' then
    raise exception 'Se requiere un nombre de usuario válido' using errcode = '22023';
  end if;
  insert into public.skyward_profiles(user_id, username) values (new.id, v_alias);
  return new;
end;
$$;
revoke all on function skyward_private.crear_perfil() from public, anon, authenticated, service_role;
drop trigger if exists skyward_crear_perfil on auth.users;
create trigger skyward_crear_perfil after insert on auth.users
  for each row execute function skyward_private.crear_perfil();

-- Sólo HMAC-SHA256 de IP/alias; no guarda IP, correo, contraseña ni tokens.
-- Una fila por clave, reutilizada cuando termina la ventana.
create table if not exists skyward_private.login_limits (
  bucket text primary key check (bucket ~ '^(alias|ip):[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  attempts integer not null check (attempts > 0)
);
create index if not exists skyward_login_limits_expiry on skyward_private.login_limits(expires_at);
alter table skyward_private.login_limits enable row level security;
revoke all on skyward_private.login_limits from public, anon, authenticated, service_role;
grant usage on schema skyward_private to service_role;
grant select, insert, update, delete on skyward_private.login_limits to service_role;

-- RPC pública únicamente por ser invocable vía Data API. No resuelve aliases/correos.
-- SECURITY INVOKER: conserva service_role, sin escalamiento de permisos del llamante.
create or replace function public.skyward_login_attempt(p_ip_hash text, p_alias_hash text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_now timestamptz := clock_timestamp();
  v_key text;
  v_max integer;
  v_seconds integer;
  v_attempts integer;
  v_expires timestamptz;
  v_allowed boolean := true;
  v_retry integer := 0;
begin
  -- IP NULL significa que el despliegue todavía no ha verificado su proxy.
  -- No mezcla a todos los usuarios en un bucket global; el alias siempre limita.
  if p_alias_hash is null or p_alias_hash !~ '^[0-9a-f]{64}$'
      or (p_ip_hash is not null and p_ip_hash !~ '^[0-9a-f]{64}$') then
    raise exception 'Hash inválido' using errcode = '22023';
  end if;
  -- Orden constante para todas las transacciones. UPSERT bloquea la fila y suma
  -- atómicamente: solicitudes simultáneas no pueden saltarse el contador.
  for v_key, v_max, v_seconds in
    select 'alias:' || p_alias_hash, 8, 900
    union all select 'ip:' || p_ip_hash, 30, 600 where p_ip_hash is not null
    order by 1
  loop
    insert into skyward_private.login_limits as limits(bucket, expires_at, attempts)
      values(v_key, v_now + v_seconds * interval '1 second', 1)
      on conflict(bucket) do update set
        expires_at = case when limits.expires_at <= v_now then excluded.expires_at else limits.expires_at end,
        attempts = case when limits.expires_at <= v_now then 1 else least(limits.attempts + 1, v_max + 1) end
      returning attempts, expires_at into v_attempts, v_expires;
    if v_attempts > v_max then
      v_allowed := false;
      v_retry := greatest(v_retry, ceil(extract(epoch from v_expires - v_now))::integer);
    end if;
  end loop;
  -- Limpieza acotada e indexada; sin cron ni extensiones. Retiene como máximo
  -- una hora extra tras expirar, salvo inactividad (se limpia al siguiente tráfico).
  delete from skyward_private.login_limits where bucket in (
    select bucket from skyward_private.login_limits
      where expires_at < v_now - interval '1 hour' order by expires_at limit 100
      for update skip locked
  );
  return jsonb_build_object('allowed', v_allowed, 'retry_after', v_retry);
end;
$$;
revoke all on function public.skyward_login_attempt(text,text) from public, anon, authenticated;
grant execute on function public.skyward_login_attempt(text,text) to service_role;

comment on table public.skyward_profiles is 'Alias de acceso. Sin correo. Lectura del perfil propio y ninguna escritura directa de clientes.';
comment on function public.skyward_login_attempt(text,text) is 'Sólo backend service_role: 8 intentos/alias/15min y, con IP verificada, 30/IP/10min; cuenta éxitos y fallos.';
commit;
