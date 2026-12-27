import { table, integer, text, index } from 'sdk/db';

// عمداً هیچ اسم یا آیدی تلگرامی از فرستنده نگه داشته نمی‌شود.
export const reports = table('reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  updateId: integer('update_id').notNull().unique(), // تلگرام ممکن است یک پیام را دوبار تحویل بدهد
  createdAt: integer('created_at').notNull(),
  kind: text('kind').notNull(), // err = اشتباه، src = منبع
  place: text('place'), // مثل decision-s03-s3-h12
  body: text('body').notNull(),
  fileId: text('file_id'),
  fileName: text('file_name'),
  doneAt: integer('done_at'),
}, (t) => ({
  doneIdx: index('idx_reports_done').on(t.doneAt),
}));
