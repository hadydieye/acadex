import { sql, type SQL } from 'drizzle-orm';
import { customType, timestamp, uuid, type AnyPgColumn } from 'drizzle-orm/pg-core';

/** Type PostgreSQL `tsvector` (colonnes générées de recherche plein texte). */
export const tsvector = customType<{ data: string }>({
  dataType: () => 'tsvector',
});

/** Configuration FTS dédiée, insensible aux accents (ESR-09, ADR-017). */
export const FTS_CONFIG = 'french_unaccent';

export const primaryId = () => uuid('id').primaryKey().defaultRandom();

export const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

export const createdAtOnly = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
};

/** Expression SQL `colonne IN ('a', 'b')` pour les contraintes CHECK. */
export function inList(column: AnyPgColumn, values: readonly (string | number)[]): SQL {
  const list = values.map((v) => (typeof v === 'number' ? String(v) : `'${v}'`)).join(', ');
  return sql`${column} in (${sql.raw(list)})`;
}
