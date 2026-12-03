import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

export const databaseName = 'elrico-audit-phase1-db'

export function verifyDatabase() {
  const inspection = spawnSync('docker', ['container', 'inspect', databaseName], { encoding: 'utf8' })
  if (inspection.status !== 0) throw new Error('Falta el contenedor local de auditoría.')
  const [container] = JSON.parse(inspection.stdout)
  if (container.Config.Labels?.['elrico.audit.phase1'] !== 'isolated' || container.HostConfig.NetworkMode !== 'none') {
    throw new Error('La identidad o el aislamiento del contenedor de auditoría no coincide.')
  }
  return container.Id
}

const fixtureDatabases = {
  valid: 'audit_demo_valid',
  inconsistent: 'audit_demo_observed',
  empty: 'audit_demo_empty',
}

export function queryDatabase(sql, database = 'postgres') {
  if (!['postgres', ...Object.values(fixtureDatabases)].includes(database)) throw new Error('Base local no reconocida.')
  const result = spawnSync('docker', [
    'exec', '-i', verifyDatabase(), 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', database,
  ], { input: sql, encoding: 'utf8', timeout: 10000 })
  if (result.status !== 0) throw new Error(result.stderr || 'Falló PostgreSQL de auditoría.')
  return result.stdout.trim()
}

export function observedDatabase(profile = 'inconsistent') {
  const database = fixtureDatabases[profile]
  if (!database) throw new Error('Configuración sintética desconocida.')
  return database
}

export function initObservedDatabases() {
  queryDatabase(`
    do $$ begin
      if not exists (select from pg_roles where rolname = 'audit_observer') then create role audit_observer nologin nobypassrls; end if;
      if not exists (select from pg_roles where rolname = 'audit_observer_partial') then create role audit_observer_partial nologin nobypassrls; end if;
    end $$;
  `)
  const schema = readFileSync(new URL('./phase2-fixture.sql', import.meta.url), 'utf8')
  const valid = readFileSync(new URL('./phase2-fixture-valid.sql', import.meta.url), 'utf8')
  const inconsistent = readFileSync(new URL('./phase2-fixture-inconsistent.sql', import.meta.url), 'utf8')
  for (const [profile, database] of Object.entries(fixtureDatabases)) {
    if (queryDatabase(`select not exists (select from pg_database where datname = '${database}');`) === 't') {
      queryDatabase(`create database ${database};`)
    }
    if (queryDatabase("select to_regclass('public.profiles') is null;", database) === 't') {
      queryDatabase(`
        begin;
        ${schema}
        ${profile === 'empty' ? '' : valid}
        ${profile === 'inconsistent' ? inconsistent : ''}
        grant usage on schema public to audit_observer_partial;
        grant select on public.notifications to audit_observer_partial;
        commit;
      `, database)
    }
  }
}

if (process.argv[2] === '--verify') {
  queryDatabase(`
    do $$ begin
      if not exists (select from pg_roles where rolname = 'anon') then create role anon; end if;
      if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
      if not exists (select from pg_roles where rolname = 'service_role') then create role service_role bypassrls; end if;
    end $$;
  `)
  if (queryDatabase("select to_regnamespace('audit_center') is null;") === 't') {
    queryDatabase(readFileSync(new URL('../../supabase/migrations/202612030001_create_audit_center.sql', import.meta.url), 'utf8'))
  }
  const phase2 = new URL('../../supabase/migrations/202612030002_audit_phase2.sql', import.meta.url)
  if (existsSync(phase2) && queryDatabase("select not exists (select from pg_proc where proname = 'audit_center_save_checks');") === 't') {
    queryDatabase(readFileSync(phase2, 'utf8'))
  }
  if (process.argv.includes('--phase2')) initObservedDatabases()
  queryDatabase(readFileSync(new URL('./storage.sql', import.meta.url), 'utf8'))
  const phase2Test = new URL('./phase2-storage.sql', import.meta.url)
  if (existsSync(phase2Test) && existsSync(phase2)) queryDatabase(readFileSync(phase2Test, 'utf8'))
  console.log('Migración, permisos, persistencia, idempotencia y filtros verificados en PostgreSQL aislado.')
}
