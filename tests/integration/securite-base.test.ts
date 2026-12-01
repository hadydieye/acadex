import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TEST_ACCOUNTS } from '../support/accounts';
import { anonClient, firstRow, signedInClient, sql } from './setup';

// Base locale migrée + `pnpm seed:test`. Toutes les lignes créées ici sont supprimées en fin de suite.

let ownerId = '';
let intruderId = '';
let yearId = '';
let semesterId = '';

beforeAll(async () => {
  const users = await sql<{ id: string; email: string }[]>`
    select id, email from auth.users where email in (${TEST_ACCOUNTS.owner.email}, ${TEST_ACCOUNTS.intruder.email})`;
  ownerId = users.find((u) => u.email === TEST_ACCOUNTS.owner.email)?.id ?? '';
  intruderId = users.find((u) => u.email === TEST_ACCOUNTS.intruder.email)?.id ?? '';
  expect(ownerId, 'pnpm seed:test doit avoir été exécuté').not.toBe('');
  await sql`delete from public.academic_years where user_id = ${ownerId}`;
  ({ id: yearId } = await firstRow(sql<{ id: string }[]>`
    insert into public.academic_years (user_id, label, start_date, end_date, is_current)
    values (${ownerId}, 'TEST-2026-2027', '2026-10-01', '2027-07-31', true) returning id`));
  ({ id: semesterId } = await firstRow(sql<{ id: string }[]>`
    insert into public.semesters (user_id, academic_year_id, name, start_date, end_date, is_current)
    values (${ownerId}, ${yearId}, 'Semestre 1', '2026-10-01', '2027-02-15', true) returning id`));
});

afterAll(async () => {
  await sql`delete from public.academic_years where user_id = ${ownerId}`;
  await sql.end();
});

describe('Authentification', () => {
  it('TC-AUTH-002 — l’inscription publique est refusée', async () => {
    const { data, error } = await anonClient().auth.signUp({
      email: `visiteur-${Date.now()}@acadex.test`,
      password: 'Visiteur-Mot-De-Passe-1',
    });
    expect(error).not.toBeNull();
    expect(data.user).toBeNull();
  });
});

describe('RLS (NFR-SEC-003, ADR-014)', () => {
  it('la clé anon ne lit aucune ligne', async () => {
    const { data, error } = await anonClient().from('academic_years').select('id');
    expect(data ?? []).toHaveLength(0);
    // `anon` n'a plus aucun privilège : PostgREST renvoie une erreur de permission.
    expect(error).not.toBeNull();
  });

  it('un autre utilisateur authentifié ne voit pas les lignes du propriétaire', async () => {
    const { client } = await signedInClient(
      TEST_ACCOUNTS.intruder.email,
      TEST_ACCOUNTS.intruder.password,
    );
    const { data } = await client.from('academic_years').select('id').eq('id', yearId);
    expect(data ?? []).toHaveLength(0);
    const { error } = await client.from('academic_years').insert({
      user_id: ownerId,
      label: 'piratage',
      start_date: '2026-01-01',
      end_date: '2026-12-31',
    });
    expect(error).not.toBeNull();
    expect(intruderId).not.toBe(ownerId);
  });

  it('le propriétaire authentifié lit ses propres lignes via PostgREST', async () => {
    const { client } = await signedInClient(
      TEST_ACCOUNTS.owner.email,
      TEST_ACCOUNTS.owner.password,
    );
    const { data, error } = await client
      .from('academic_years')
      .select('id, label')
      .eq('id', yearId);
    expect(error).toBeNull();
    expect(data).toEqual([{ id: yearId, label: 'TEST-2026-2027' }]);
  });
});

describe('Contraintes du schéma (DATABASE_SCHEMA v1.1)', () => {
  it('TC-ACAD-004 (base) — jamais deux semestres courants', async () => {
    await expect(sql`
      insert into public.semesters (user_id, academic_year_id, name, start_date, end_date, is_current)
      values (${ownerId}, ${yearId}, 'Semestre 2', '2027-02-16', '2027-07-31', true)`).rejects.toThrow(
      /semesters_one_current_idx/,
    );
  });

  it('TC-ACAD-005 (base) — unicité des matières insensible à la casse et aux accents', async () => {
    await sql`insert into public.subjects (user_id, semester_id, name) values (${ownerId}, ${semesterId}, 'Probabilités')`;
    await expect(
      sql`insert into public.subjects (user_id, semester_id, name) values (${ownerId}, ${semesterId}, 'probabilites')`,
    ).rejects.toThrow(/subjects_name_unique_idx/);
  });

  it('ADR-018 — cinq états de chapitre, « Maîtrisé » jamais forcé', async () => {
    const { id: subjectId } = await firstRow(sql<{ id: string }[]>`
      insert into public.subjects (user_id, semester_id, name) values (${ownerId}, ${semesterId}, 'Algèbre') returning id`);
    const [chapter] = await sql<{ id: string; status: string }[]>`
      insert into public.chapters (user_id, subject_id, title, status) values (${ownerId}, ${subjectId}, 'Matrices', 'read')
      returning id, status`;
    expect(chapter?.status).toBe('read');
    await expect(
      sql`update public.chapters set status = 'reviewed' where id = ${chapter!.id}`,
    ).rejects.toThrow(/chapters_status_check/);
    await expect(
      sql`update public.chapters set status_override = 'mastered' where id = ${chapter!.id}`,
    ).rejects.toThrow(/chapters_status_override_check/);
  });

  it('ADR-006 — la maîtrise reste ≤ 40 % sans validation pratique', async () => {
    const { id: subjectId } = await firstRow(sql<{ id: string }[]>`
      insert into public.subjects (user_id, semester_id, name) values (${ownerId}, ${semesterId}, 'Statistiques') returning id`);
    const { id: chapterId } = await firstRow(sql<{ id: string }[]>`
      insert into public.chapters (user_id, subject_id, title) values (${ownerId}, ${subjectId}, 'Lois usuelles') returning id`);
    await expect(sql`
      insert into public.progress_records (user_id, chapter_id, computed_mastery_pct, has_practical_validation)
      values (${ownerId}, ${chapterId}, 55, false)`).rejects.toThrow(
      /progress_records_mastery_check/,
    );
  });

  it('updated_at est maintenu par trigger', async () => {
    const [before] = await sql<
      { updated_at: Date }[]
    >`select updated_at from public.academic_years where id = ${yearId}`;
    await sql`select pg_sleep(0.01)`;
    const [after] = await sql<{ updated_at: Date }[]>`
      update public.academic_years set label = 'TEST-2026-2027' where id = ${yearId} returning updated_at`;
    expect(after!.updated_at.getTime()).toBeGreaterThan(before!.updated_at.getTime());
  });
});

describe('Recherche plein texte (ADR-017, ESR-09)', () => {
  it('TC-SRCH-003 (base) — « algebre » trouve une note « Algèbre linéaire »', async () => {
    const { id: subjectId } = await firstRow(sql<{ id: string }[]>`
      insert into public.subjects (user_id, semester_id, name) values (${ownerId}, ${semesterId}, 'Analyse') returning id`);
    const { id: chapterId } = await firstRow(sql<{ id: string }[]>`
      insert into public.chapters (user_id, subject_id, title) values (${ownerId}, ${subjectId}, 'Espaces vectoriels') returning id`);
    await sql`insert into public.notes (user_id, chapter_id, title, content_json, content_markdown)
              values (${ownerId}, ${chapterId}, 'Algèbre linéaire', '{}'::jsonb, 'Les matrices inversibles')`;
    const rows = await sql<{ title: string }[]>`
      select title from public.notes
      where user_id = ${ownerId} and search_vector @@ websearch_to_tsquery('french_unaccent', 'algebre')`;
    expect(rows.map((r) => r.title)).toContain('Algèbre linéaire');
    const stemmed = await sql`
      select 1 from public.notes
      where user_id = ${ownerId} and search_vector @@ websearch_to_tsquery('french_unaccent', 'matrice inversible')`;
    expect(stemmed.length).toBeGreaterThan(0);
  });
});

describe('Infrastructure (ARCHITECTURE §4.4, SECURITY §4)', () => {
  it('les files PGMQ existent', async () => {
    const queues = await sql<{ queue_name: string }[]>`select queue_name from pgmq.list_queues()`;
    expect(queues.map((q) => q.queue_name)).toEqual(
      expect.arrayContaining(['document_extraction', 'automation_jobs']),
    );
  });

  it('le bucket acadex-documents est privé et limité à 50 Mo', async () => {
    const [bucket] = await sql<{ public: boolean; file_size_limit: string | number }[]>`
      select public, file_size_limit from storage.buckets where id = 'acadex-documents'`;
    expect(bucket?.public).toBe(false);
    // file_size_limit est un bigint, renvoyé sous forme de chaîne par le pilote.
    expect(Number(bucket?.file_size_limit)).toBe(52428800);
  });

  it('le rôle acadex_worker ne peut pas modifier le classement (BR-035)', async () => {
    const [grant] = await sql<{ allowed: boolean }[]>`
      select has_column_privilege('acadex_worker', 'public.documents', 'chapter_id', 'UPDATE') as allowed`;
    expect(grant?.allowed).toBe(false);
    const [extraction] = await sql<{ allowed: boolean }[]>`
      select has_column_privilege('acadex_worker', 'public.documents', 'extraction_status', 'UPDATE') as allowed`;
    expect(extraction?.allowed).toBe(true);
  });
});
