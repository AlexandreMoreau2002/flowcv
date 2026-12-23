import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core'
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name'),
  locale: text('locale'),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull()
})

export const agentTokens = sqliteTable('agent_tokens', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  client: text('client').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  createdAt: text('created_at').notNull(),
  lastUsedAt: text('last_used_at'),
  revokedAt: text('revoked_at')
})

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: text('expires_at').notNull(),
  createdAt: text('created_at').notNull()
})

export const passwordResets = sqliteTable('password_resets', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: text('expires_at').notNull(),
  usedAt: text('used_at'),
  createdAt: text('created_at').notNull()
})

// Une mise en page et un plan de sections, sans contenu. `layoutAt` ne change pas au renommage.
export const templates = sqliteTable('templates', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  layout: text('layout').notNull(),
  plan: text('plan').notNull(),
  layoutAt: text('layout_at').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull()
})

export const cvs = sqliteTable('cvs', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  kind: text('kind').notNull(),
  sourceCvId: text('source_cv_id').references((): AnySQLiteColumn => cvs.id, { onDelete: 'set null' }),
  currentRevisionId: text('current_revision_id'),
  // Le template d'origine et sa version appliquée. La mise en page du CV reste une copie dans ses révisions.
  templateId: text('template_id').references(() => templates.id, { onDelete: 'set null' }),
  templateLayoutAt: text('template_layout_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull()
})

export const revisions = sqliteTable('revisions', {
  id: text('id').primaryKey(),
  cvId: text('cv_id').notNull().references(() => cvs.id, { onDelete: 'cascade' }),
  ownerId: text('owner_id').notNull(),
  number: integer('number').notNull(),
  document: text('document').notNull(),
  author: text('author').notNull(),
  via: text('via').notNull(),
  label: text('label').notNull(),
  baseRevisionId: text('base_revision_id'),
  restoredFromId: text('restored_from_id'),
  idempotencyKey: text('idempotency_key'),
  createdAt: text('created_at').notNull()
}, (table) => ({
  cvNumberUnique: uniqueIndex('revisions_cv_number_unique').on(table.cvId, table.number),
  cvIdempotencyUnique: uniqueIndex('revisions_cv_idempotency_key_unique').on(table.cvId, table.idempotencyKey)
}))

export const applications = sqliteTable('applications', {
  id: text('id').primaryKey(),
  cvId: text('cv_id').notNull().unique().references(() => cvs.id, { onDelete: 'cascade' }),
  ownerId: text('owner_id').notNull(),
  company: text('company'),
  role: text('role'),
  link: text('link'),
  text: text('text').notNull(),
  details: text('details'),
  createdAt: text('created_at').notNull()
})

export const exports = sqliteTable('exports', {
  id: text('id').primaryKey(),
  revisionId: text('revision_id').notNull().unique().references(() => revisions.id, { onDelete: 'cascade' }),
  cvId: text('cv_id').notNull(),
  ownerId: text('owner_id').notNull(),
  path: text('path').notNull(),
  sha256: text('sha256').notNull(),
  size: integer('size').notNull(),
  pageCount: integer('page_count').notNull(),
  text: text('text').notNull(),
  createdAt: text('created_at').notNull(),
  // Rempli quand un agent a reçu les images du PDF, pas quand le serveur le contrôle.
  reviewedAt: text('reviewed_at')
})

// Le contrôle d'une révision. La lisibilité est figée ; la correspondance suit l'offre et la Data (`matchKey`).
export const revisionChecks = sqliteTable('revision_checks', {
  revisionId: text('revision_id').primaryKey().references(() => revisions.id, { onDelete: 'cascade' }),
  version: integer('version').notNull(),
  measure: text('measure').notNull(),
  readability: text('readability').notNull(),
  match: text('match'),
  matchKey: text('match_key'),
  createdAt: text('created_at').notNull()
})

export const dataRevisions = sqliteTable('data_revisions', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  number: integer('number').notNull(),
  document: text('document').notNull(),
  author: text('author').notNull(),
  via: text('via').notNull(),
  label: text('label').notNull(),
  baseRevisionId: text('base_revision_id'),
  restoredFromId: text('restored_from_id'),
  idempotencyKey: text('idempotency_key'),
  createdAt: text('created_at').notNull()
}, (table) => ({
  ownerNumberUnique: uniqueIndex('data_revisions_owner_number_unique').on(table.ownerId, table.number),
  ownerIdempotencyUnique: uniqueIndex('data_revisions_owner_idempotency_key_unique').on(table.ownerId, table.idempotencyKey)
}))

export const dataFiles = sqliteTable('data_files', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  name: text('name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  sha256: text('sha256').notNull(),
  path: text('path').notNull(),
  readAt: text('read_at'),
  createdAt: text('created_at').notNull()
})

export const schema = { users, sessions, templates, cvs, revisions, applications, exports, revisionChecks, agentTokens, passwordResets, dataRevisions, dataFiles }

export type User = typeof users.$inferSelect
export type AgentToken = typeof agentTokens.$inferSelect
export type Session = typeof sessions.$inferSelect
export type Cv = typeof cvs.$inferSelect
export type Template = typeof templates.$inferSelect
export type Revision = typeof revisions.$inferSelect
export type Application = typeof applications.$inferSelect
export type Export = typeof exports.$inferSelect
export type RevisionCheck = typeof revisionChecks.$inferSelect
export type DataRevision = typeof dataRevisions.$inferSelect
export type DataFile = typeof dataFiles.$inferSelect
