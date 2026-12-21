-- Skyward / sincronización v1. SQL aplicado el 2026-09-20.
-- Esquema de Supabase usado por Skyward.
-- RLS/grants/CAS/retry verificados remotamente con fixtures y rollback (0 restantes).
-- Futuras instalaciones: confirmar proyecto y ejecutar bajo propietario administrativo.
-- El navegador usa publishable key + JWT del usuario; nunca service_role.
begin;

create schema if not exists skyward_private;
revoke all on schema skyward_private from public, anon, authenticated;
grant usage on schema skyward_private to authenticated;

create table if not exists public.skyward_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision between 1 and 9007199254740991),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  mutation_id uuid not null,
  updated_at timestamptz not null default now()
);
alter table public.skyward_snapshots enable row level security;
revoke all on public.skyward_snapshots from public, anon, authenticated;
grant select on public.skyward_snapshots to authenticated;
-- No amplía silenciosamente una tabla homónima con otras políticas permisivas.
do $$ begin
  if exists (select 1 from pg_catalog.pg_policy
    where polrelid='public.skyward_snapshots'::regclass and polname <> 'skyward_leer_propio') then
    raise exception 'Revisar políticas existentes de skyward_snapshots antes de instalar';
  end if;
end $$;
drop policy if exists skyward_leer_propio on public.skyward_snapshots;
create policy skyward_leer_propio on public.skyward_snapshots
  for select to authenticated using ((select auth.uid()) = user_id);

-- La función privilegiada es privada: escribe sólo la fila de auth.uid().
-- No hay grants de escritura directa: todos los cambios pasan por el CAS.
create or replace function skyward_private.guardar_snapshot(
  p_revision bigint, p_snapshot jsonb, p_mutacion uuid
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_fila public.skyward_snapshots%rowtype;
  v_tabla text;
begin
  if v_usuario is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'Autenticación de usuario requerida' using errcode = '42501';
  end if;
  if p_revision is null or p_revision < 0 or p_revision >= 9007199254740991
     or p_mutacion is null or jsonb_typeof(p_snapshot) is distinct from 'object'
     or p_snapshot->'version' is distinct from '3'::jsonb then
    raise exception 'Snapshot o revisión inválidos' using errcode = '22023';
  end if;
  -- jsonb::text puede incluir espacios: el cliente reserva margen en su límite.
  if octet_length(p_snapshot::text) > 10485760 then
    raise exception 'El snapshot supera 10 MiB' using errcode = '22023';
  end if;
  foreach v_tabla in array array['cuentas','categorias','movimientos','metas','ajustes',
      'rituales','deudas','abonos','beneficios','personas','grupos','gastosGrupo',
      'pagosGrupo','adjuntos'] loop
    if jsonb_typeof(p_snapshot->v_tabla) is distinct from 'array' then
      raise exception 'Falta tabla de respaldo: %', v_tabla using errcode = '22023';
    end if;
  end loop;

  select * into v_fila from public.skyward_snapshots
    where user_id = v_usuario for update;
  if not found and p_revision = 0 then
    insert into public.skyward_snapshots(user_id,revision,snapshot,mutation_id)
      values(v_usuario,1,p_snapshot,p_mutacion)
      on conflict(user_id) do nothing returning * into v_fila;
    if found then
      return jsonb_build_object('aceptado',true,'revision',v_fila.revision,
        'mutation_id',v_fila.mutation_id,'updated_at',v_fila.updated_at,'user_id',v_usuario);
    end if;
    -- Otro dispositivo creó la fila mientras esperábamos la inserción única.
    select * into v_fila from public.skyward_snapshots
      where user_id = v_usuario for update;
  end if;

  if v_fila.user_id is null then
    return jsonb_build_object('aceptado',false,'revision',0,'user_id',v_usuario);
  end if;
  if v_fila.mutation_id = p_mutacion then
    -- Un UUID nunca puede representar dos cuerpos distintos.
    if v_fila.snapshot is distinct from p_snapshot then
      raise exception 'La operación ya existe con otro contenido' using errcode = '22023';
    end if;
    return jsonb_build_object('aceptado',true,'revision',v_fila.revision,
      'mutation_id',v_fila.mutation_id,'updated_at',v_fila.updated_at,'user_id',v_usuario);
  end if;
  if v_fila.revision <> p_revision then
    return jsonb_build_object('aceptado',false,'revision',v_fila.revision,
      'mutation_id',v_fila.mutation_id,'updated_at',v_fila.updated_at,'user_id',v_usuario);
  end if;
  update public.skyward_snapshots set snapshot=p_snapshot,
    revision=revision+1, mutation_id=p_mutacion, updated_at=clock_timestamp()
    where user_id=v_usuario returning * into v_fila;
  return jsonb_build_object('aceptado',true,'revision',v_fila.revision,
    'mutation_id',v_fila.mutation_id,'updated_at',v_fila.updated_at,'user_id',v_usuario);
end;
$$;
revoke all on function skyward_private.guardar_snapshot(bigint,jsonb,uuid) from public, anon, authenticated;
grant execute on function skyward_private.guardar_snapshot(bigint,jsonb,uuid) to authenticated;

create or replace function public.skyward_guardar_snapshot(
  p_revision bigint, p_snapshot jsonb, p_mutacion uuid
) returns jsonb language sql security invoker set search_path = '' as $$
  select skyward_private.guardar_snapshot(p_revision,p_snapshot,p_mutacion);
$$;
revoke all on function public.skyward_guardar_snapshot(bigint,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.skyward_guardar_snapshot(bigint,jsonb,uuid) to authenticated;

comment on table public.skyward_snapshots is
  'Snapshot financiero por usuario. SELECT propio con RLS; toda escritura exige CAS mediante RPC.';
notify pgrst, 'reload schema';
commit;

-- Verificación posterior, con dos usuarios reales de PRUEBA y cliente anon:
-- 1) anon no lee/escribe/ejecuta RPC; A nunca lee la fila de B.
-- 2) A no puede INSERT/UPDATE/DELETE directo; RPC no acepta user_id.
-- 3) dos RPC con revisión N: sólo una avanza a N+1; repetir su UUID no avanza.
-- 4) snapshot incompleto, UUID reutilizado con otro cuerpo y >10MiB fallan.
-- 5) ejecutar advisors de seguridad y verificar que skyward_private NO esté expuesto.
