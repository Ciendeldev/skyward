/** SQL de producción en PostgreSQL WASM efímero: roles y RLS reales.
 * Sin conexiones de red, sin datos personales ni Supabase. No simula carreras
 * entre conexiones: este runtime serializa las consultas de una sola conexión.
 * Ejecutar con SKYWARD_PGLITE apuntando al paquete externo @electric-sql/pglite.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const runtime = process.env.SKYWARD_PGLITE
const A = 'a1234567-1234-4567-89ab-0123456789ab'
const B = 'b1234567-1234-4567-89ab-0123456789ab'
const M1 = '11111111-1111-4111-8111-111111111111'
const M2 = '22222222-2222-4222-8222-222222222222'
const M3 = '33333333-3333-4333-8333-333333333333'
const TABLAS = ['cuentas', 'categorias', 'movimientos', 'metas', 'ajustes', 'rituales', 'deudas', 'abonos',
  'beneficios', 'personas', 'grupos', 'gastosGrupo', 'pagosGrupo', 'adjuntos']
const snapshot = marca => ({ version: 3, ...Object.fromEntries(TABLAS.map(t => [t, []])),
  cuentas: [{ id: 1, nombre: marca, saldoInicial: 1200, moneda: 'PYG' }] })
const rechazado = async (promesa, codigo) => assert.rejects(promesa, error => error.code === codigo)

test('esquema-nube.sql: permisos, aislamiento e integridad CAS sobre PostgreSQL real aislado', { skip: !runtime }, async t => {
  const { PGlite } = require(path.resolve(runtime))
  const db = new PGlite()
  const sql = fs.readFileSync(new URL('../docs/esquema-nube.sql', import.meta.url), 'utf8')
  const asumir = async (id, anonymous = false) => {
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claim.sub',$1,false), set_config('request.jwt.claims',$2,false)",
      [id ?? '', JSON.stringify({ sub: id, is_anonymous: anonymous })])
  }
  const limpiar = async () => { await db.exec('reset role; truncate public.skyward_snapshots') }
  const guardar = async (revision, body, mutation) => (await db.query(
    'select public.skyward_guardar_snapshot($1::bigint,$2::jsonb,$3::uuid) as result', [revision, body, mutation],
  )).rows[0].result
  const filas = async () => (await db.query('select user_id, revision, snapshot, mutation_id, updated_at from public.skyward_snapshots')).rows
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;
      create function auth.jwt() returns jsonb language sql stable as $$
        select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
      $$;
      grant usage on schema auth to authenticated;
      grant execute on function auth.uid(), auth.jwt() to authenticated;
    `)
    await db.query('insert into auth.users values ($1),($2)', [A, B])
    await db.exec(sql)
    await db.exec(sql) // Reaplicar no amplía grants ni genera políticas duplicadas.

    await t.test('A y B sólo leen su fila; payload user_id ajeno nunca cambia el propietario', async () => {
      await limpiar()
      await asumir(A)
      assert.equal((await guardar(0, { ...snapshot('A'), user_id: B }, M1)).user_id, A)
      await asumir(B)
      assert.deepEqual(await filas(), [])
      assert.equal((await guardar(0, snapshot('B'), M2)).user_id, B)
      assert.deepEqual((await filas()).map(r => r.user_id), [B])
      assert.equal((await db.query('select * from public.skyward_snapshots where user_id=$1', [A])).rows.length, 0)
      await asumir(A)
      assert.deepEqual((await filas()).map(r => r.user_id), [A])
      assert.equal((await filas())[0].snapshot.cuentas[0].nombre, 'A')
      await db.exec('reset role')
      assert.equal((await filas()).length, 2)
    })

    await t.test('anon carece de SELECT/RPC; authenticated no escribe directo ni aunque sea su fila', async () => {
      await limpiar()
      await asumir(A)
      await guardar(0, snapshot('A'), M1)
      for (const consulta of [
        { sql: 'insert into public.skyward_snapshots(user_id,revision,snapshot,mutation_id) values($1,1,$2,$3)', args: [B, snapshot('B'), M2] },
        { sql: 'update public.skyward_snapshots set revision=999 where user_id=$1', args: [A] },
        { sql: 'delete from public.skyward_snapshots where user_id=$1', args: [A] },
        { sql: 'truncate public.skyward_snapshots', args: [] },
      ]) await rechazado(db.query(consulta.sql, consulta.args), '42501')
      await db.exec('reset role; set role anon')
      await rechazado(db.query('select * from public.skyward_snapshots'), '42501')
      await rechazado(guardar(0, snapshot('anon'), M3), '42501')
      await rechazado(db.query('select skyward_private.guardar_snapshot($1,$2,$3)', [0, snapshot('anon'), M3]), '42501')
      await db.exec('reset role')
      const grants = (await db.query(`select
        has_function_privilege('anon','public.skyward_guardar_snapshot(bigint,jsonb,uuid)','EXECUTE') as anon,
        has_function_privilege('authenticated','public.skyward_guardar_snapshot(bigint,jsonb,uuid)','EXECUTE') as authenticated,
        has_table_privilege('authenticated','public.skyward_snapshots','INSERT,UPDATE,DELETE,TRUNCATE') as direct_write
      `)).rows[0]
      assert.deepEqual(grants, { anon: false, authenticated: true, direct_write: false })
      assert.equal((await filas())[0].revision, 1)
    })

    await t.test('sesión sin UID y usuario anónimo de Auth no pueden invocar la escritura privilegiada', async () => {
      await limpiar()
      await asumir(null)
      assert.deepEqual(await filas(), [])
      await rechazado(guardar(0, snapshot('sin identidad'), M1), '42501')
      await asumir(A, true)
      await rechazado(guardar(0, snapshot('anónimo'), M1), '42501')
      await rechazado(db.query('select skyward_private.guardar_snapshot($1,$2,$3)', [0, snapshot('anónimo'), M1]), '42501')
      await db.exec('reset role')
      assert.deepEqual(await filas(), [])
    })

    await t.test('CAS crea sólo con revisión cero; revisión antigua o futura no pisa los datos', async () => {
      await limpiar()
      await asumir(A)
      assert.deepEqual(await guardar(3, snapshot('no crear'), M1), { aceptado: false, revision: 0, user_id: A })
      assert.deepEqual(await filas(), [])
      const primera = await guardar(0, snapshot('primera'), M1)
      assert.equal(primera.aceptado, true)
      assert.equal(primera.revision, 1)
      const conflicto = await guardar(0, snapshot('obsoleta'), M2)
      assert.equal(conflicto.aceptado, false)
      assert.equal(conflicto.revision, 1)
      assert.equal(conflicto.mutation_id, M1)
      assert(!('snapshot' in conflicto))
      assert.equal((await guardar(4, snapshot('futura'), M2)).aceptado, false)
      assert.equal((await filas())[0].snapshot.cuentas[0].nombre, 'primera')
      const segunda = await guardar(1, snapshot('segunda'), M2)
      assert.equal(segunda.aceptado, true)
      assert.equal(segunda.revision, 2)
      assert.equal((await filas())[0].snapshot.cuentas[0].nombre, 'segunda')
      assert.equal((await guardar(1, snapshot('otro dispositivo antiguo'), M3)).aceptado, false)
      assert.equal((await filas())[0].revision, 2)
    })

    await t.test('reintento idéntico conserva revisión/fecha; mismo UUID vigente con otro cuerpo se rechaza', async () => {
      await limpiar()
      await asumir(A)
      const body = snapshot('original')
      const primera = await guardar(0, body, M1)
      assert.deepEqual(await guardar(0, body, M1), primera)
      // jsonb compara contenido, no el orden textual de las claves.
      assert.deepEqual(await guardar(0, Object.fromEntries(Object.entries(body).reverse()), M1), primera)
      await rechazado(guardar(1, snapshot('contenido cambiado'), M1), '22023')
      assert.equal((await filas())[0].snapshot.cuentas[0].nombre, 'original')
      const segunda = await guardar(1, snapshot('más reciente'), M2)
      assert.deepEqual(await guardar(1, snapshot('más reciente'), M2), segunda)
      // Un retry antiguo después de otra operación no se trata como éxito, ni pisa.
      const retryAntiguo = await guardar(0, body, M1)
      assert.equal(retryAntiguo.aceptado, false)
      assert.equal(retryAntiguo.revision, 2)
      assert.equal((await filas())[0].snapshot.cuentas[0].nombre, 'más reciente')
    })

    await t.test('snapshot inválido, incompleto, excesivo y límites numéricos fallan sin mutación parcial', async () => {
      await limpiar()
      await asumir(A)
      const base = snapshot('válida')
      await guardar(0, base, M1)
      for (const revision of [null, -1, '9007199254740991']) await rechazado(guardar(revision, base, M2), '22023')
      await rechazado(guardar(1, base, null), '22023')
      for (const body of [null, [], { ...base, version: 2 }, { ...base, version: '3' }])
        await rechazado(guardar(1, body, M2), '22023')
      for (const tabla of TABLAS) {
        const incompleto = { ...base }; delete incompleto[tabla]
        await rechazado(guardar(1, incompleto, M2), '22023')
        await rechazado(guardar(1, { ...base, [tabla]: {} }, M2), '22023')
      }
      await rechazado(guardar(1, { ...base, extra: 'x'.repeat(10 * 1024 * 1024) }, M2), '22023')
      const [actual] = await filas()
      assert.equal(actual.revision, 1)
      assert.equal(actual.mutation_id, M1)
      assert.deepEqual(actual.snapshot, base)
    })

    await t.test('al borrar el usuario cae sólo su snapshot; no se amplían políticas extra al instalar', async () => {
      await limpiar()
      await asumir(A); await guardar(0, snapshot('A'), M1)
      await asumir(B); await guardar(0, snapshot('B'), M2)
      await db.exec('reset role')
      await db.query('delete from auth.users where id=$1', [A])
      assert.deepEqual((await filas()).map(r => r.user_id), [B])
      await db.exec('create policy politica_ajena on public.skyward_snapshots for select to authenticated using(true)')
      await assert.rejects(db.exec(sql), /Revisar políticas existentes/)
      await db.exec('rollback')
      // La prueba introdujo esta política deliberadamente; se retira en la DB efímera.
      await db.exec('drop policy politica_ajena on public.skyward_snapshots')
      await asumir(B)
      assert.deepEqual((await filas()).map(r => r.user_id), [B])
    })
  } finally { await db.close() }
})
