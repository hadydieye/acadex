import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { chapters, lessons, subjects } from './academics';
import { createdAtOnly, FTS_CONFIG, inList, primaryId, timestamps, tsvector } from './_helpers';
import { DOCUMENT_TYPES, EXTRACTION_STATUSES } from './enums';
import { ownerId } from './profiles';

export const MAX_FILE_SIZE_BYTES = 52_428_800; // 50 Mo (BR-031)

export type ExtractionWarning = {
  code: 'NO_TEXT' | 'OCR_PARTIAL' | 'INDEX_TRUNCATED';
  pages?: number[];
};

// §3.7 — métadonnées ; le texte est dans document_pages (ADR-017).
export const documents = pgTable(
  'documents',
  {
    id: primaryId(),
    userId: ownerId(),
    subjectId: uuid('subject_id').references(() => subjects.id, { onDelete: 'set null' }),
    chapterId: uuid('chapter_id').references(() => chapters.id, { onDelete: 'set null' }),
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    originalFilename: text('original_filename').notNull(),
    storagePath: text('storage_path').notNull().unique(),
    mimeType: text('mime_type').notNull(),
    fileSizeBytes: bigint('file_size_bytes', { mode: 'number' }).notNull(),
    contentHash: text('content_hash'),
    documentType: text('document_type', { enum: DOCUMENT_TYPES }).notNull().default('autre'),
    extractionStatus: text('extraction_status', { enum: EXTRACTION_STATUSES })
      .notNull()
      .default('uploaded'),
    extractionError: text('extraction_error'),
    extractionWarnings: jsonb('extraction_warnings')
      .$type<ExtractionWarning[]>()
      .notNull()
      .default([]),
    extractionStartedAt: timestamp('extraction_started_at', { withTimezone: true }),
    pageCount: integer('page_count'),
    suggestedSubjectId: uuid('suggested_subject_id').references(() => subjects.id, {
      onDelete: 'set null',
    }),
    suggestedChapterId: uuid('suggested_chapter_id').references(() => chapters.id, {
      onDelete: 'set null',
    }),
    suggestionConfidence: numeric('suggestion_confidence', { precision: 3, scale: 2 }),
    classificationConfirmed: boolean('classification_confirmed').notNull().default(false),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql.raw(`to_tsvector('${FTS_CONFIG}'::regconfig, coalesce(title, ''))`),
    ),
    ...timestamps,
  },
  (t) => [
    check(
      'documents_size_check',
      sql`${t.fileSizeBytes} > 0 and ${t.fileSizeBytes} <= ${sql.raw(String(MAX_FILE_SIZE_BYTES))}`,
    ),
    check('documents_type_check', inList(t.documentType, DOCUMENT_TYPES)),
    check('documents_status_check', inList(t.extractionStatus, EXTRACTION_STATUSES)),
    index('documents_search_idx').using('gin', t.searchVector),
    index('documents_user_classification_idx').on(t.userId, t.subjectId, t.chapterId),
    index('documents_user_status_idx').on(t.userId, t.extractionStatus),
    index('documents_user_hash_idx').on(t.userId, t.contentHash),
  ],
);

// §3.16 — texte extrait et index par page (ESR-11, ADR-017). Immuable : remplacé à chaque extraction.
export const documentPages = pgTable(
  'document_pages',
  {
    id: primaryId(),
    userId: ownerId(),
    documentId: uuid('document_id')
      .notNull()
      .references(() => documents.id, { onDelete: 'cascade' }),
    page: integer('page').notNull(),
    text: text('text').notNull(),
    ocrUsed: boolean('ocr_used').notNull().default(false),
    searchVector: tsvector('search_vector').generatedAlwaysAs(
      sql.raw(`to_tsvector('${FTS_CONFIG}'::regconfig, text)`),
    ),
    ...createdAtOnly,
  },
  (t) => [
    check('document_pages_page_check', sql`${t.page} >= 1`),
    uniqueIndex('document_pages_document_page_idx').on(t.documentId, t.page),
    index('document_pages_search_idx').using('gin', t.searchVector),
    index('document_pages_user_document_idx').on(t.userId, t.documentId),
  ],
);
