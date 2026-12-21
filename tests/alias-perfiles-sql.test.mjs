/** PostgreSQL WASM efímero. SKYWARD_PGLITE apunta al paquete instalado fuera del proyecto.
 * No hay conexiones de red ni acceso a Supabase. No se sustituye RLS por mocks JS.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { test } from 'node:test'
const require = createRequire(import.meta.url)
const runtime = process.env.SKYWARD_PGLITE

test('SQL real: trigger, unicidad, aislamiento de perfiles, grants y ventanas del limiter', { skip: !runtime }, async () => {
  const { PGlite } = require(path.resolve(runtime))
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;
      grant usage on schema auth to authenticated;
      grant execute on function auth.uid() to authenticated;
    `)
    const sql = fs.readFileSync(new URL('../docs/esquema-perfiles.sql', import.meta.url), 'utf8')
    await db.exec(sql)
    await db.exec(sql) // Reaplicación no amplía permisos ni duplica triggers.
    const a = 'a1234567-1234-4567-89ab-0123456789ab'
    const b = 'b1234567-1234-4567-89ab-0123456789ab'
    await db.query('insert into auth.users values ($1,$2),($3,$4)', [a, { username: ' Alice_1 ', user_id: b, role: 'admin' }, b, { username: 'bob_2' }])
    assert.deepEqual((await db.query('select user_id,username from public.skyward_profiles order by username')).rows,
      [{ user_id: a, username: 'alice_1' }, { user_id: b, username: 'bob_2' }])
    for (const username of ['ALICE_1', 'a', 'a-b', 'álice', '', 123, null]) {
      await assert.rejects(db.query('insert into auth.users values ($1,$2)', ['c1234567-1234-4567-89ab-0123456789ab', { username }]))
    }
    await db.query("update auth.users set raw_user_meta_data = '{\"username\":\"robado\"}' where id=$1", [a])
    assert.equal((await db.query('select username from public.skyward_profiles where user_id=$1', [a])).rows[0].username, 'alice_1')
    await db.exec('set role anon')
    await assert.rejects(db.query('select * from public.skyward_profiles'))
    await assert.rejects(db.query("select public.skyward_login_attempt(repeat('a',64),repeat('b',64))"))
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [a])
    assert.deepEqual((await db.query('select username from public.skyward_profiles')).rows, [{ username: 'alice_1' }])
    for (const q of ["insert into public.skyward_profiles values ('d1234567-1234-4567-89ab-0123456789ab','xxy')",
      "update public.skyward_profiles set username='robado'", 'delete from public.skyward_profiles',
      'select * from skyward_private.login_limits', "select public.skyward_login_attempt(repeat('a',64),repeat('b',64))"])
      await assert.rejects(db.query(q))
    await db.exec('reset role; set role service_role')
    assert.equal((await db.query('select username from public.skyward_profiles')).rows.length, 2)
    const attempt = async (ip, alias) => (await db.query('select public.skyward_login_attempt($1,$2) as result', [ip.repeat(64), alias.repeat(64)])).rows[0].result
    for (let n = 0; n < 8; n++) assert.equal((await attempt('a', 'b')).allowed, true)
    assert.equal((await attempt('a', 'b')).allowed, false)
    assert.equal((await attempt('c', 'b')).allowed, false) // IP diferente no evita límite del alias.
    await db.query("update skyward_private.login_limits set expires_at=now()-interval '1 second'")
    assert.equal((await attempt('a', 'b')).allowed, true)
    for (let n = 1; n < 30; n++) {
      const alias = n.toString(16).padStart(64, '0')
      assert.equal((await db.query("select public.skyward_login_attempt(repeat('a',64),$1) as result", [alias])).rows[0].result.allowed, true)
    }
    assert.equal((await attempt('a', 'e')).allowed, false)
    for (let n = 100; n < 140; n++) {
      const alias = n.toString(16).padStart(64, '0')
      assert.equal((await db.query('select public.skyward_login_attempt(null,$1) as result', [alias])).rows[0].result.allowed, true)
    }
    // Con IP no disponible no hay contador global, pero el alias sigue protegido.
    for (let n = 0; n < 8; n++) assert.equal((await db.query("select public.skyward_login_attempt(null,repeat('f',64)) as result")).rows[0].result.allowed, true)
    assert.equal((await db.query("select public.skyward_login_attempt(null,repeat('f',64)) as result")).rows[0].result.allowed, false)
    await assert.rejects(db.query("select public.skyward_login_attempt('raw-ip','raw-alias')"))
    await db.exec('reset role')
    await db.query('delete from auth.users where id=$1', [a])
    assert.equal((await db.query('select * from public.skyward_profiles')).rows.length, 1)
  } finally { await db.close() }
})
