import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
export const portfolioContent=sqliteTable('portfolio_content',{
  id:integer('id').primaryKey(),
  revision:integer('revision').notNull(),
  content:text('content').notNull(),
  updatedBy:text('updated_by').notNull(),
  updatedAt:text('updated_at').notNull(),
});
