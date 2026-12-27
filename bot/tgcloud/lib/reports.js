import { db } from 'sdk';
import { placeLabel } from './place.js';

export async function saveReport(r) {
  await db.run(
    `INSERT OR IGNORE INTO reports (update_id, created_at, kind, place, body, file_id, file_name)
     VALUES (:updateId, :createdAt, :kind, :place, :body, :fileId, :fileName)`,
    {
      ':updateId': r.updateId, ':createdAt': r.createdAt, ':kind': r.kind, ':place': r.place,
      ':body': r.body, ':fileId': r.fileId, ':fileName': r.fileName,
    },
  );
  const row = await db.get('SELECT id FROM reports WHERE update_id = :u', { ':u': r.updateId });
  return row.id;
}

export function openReports(afterId = 0, limit = 1000) {
  return db.all(
    `SELECT id, created_at, kind, place, body, file_id, file_name FROM reports
     WHERE done_at IS NULL AND id > :after ORDER BY id LIMIT :limit`,
    { ':after': afterId, ':limit': limit },
  );
}

export async function markDone(ids, now) {
  let n = 0;
  for (const id of ids) {
    const res = await db.run('UPDATE reports SET done_at = :now WHERE id = :id AND done_at IS NULL', { ':now': now, ':id': id });
    n += res.rowsAffected;
  }
  return n;
}

export function reportsToText(rows) {
  const parts = rows.map((r) => [
    `### ${r.id} · ${r.kind === 'src' ? 'منبع' : 'اشتباه'} · ${placeLabel(r.place)}`,
    `زمان: ${new Date(r.created_at * 1000).toISOString().slice(0, 16)} UTC` + (r.place ? ` · جا: ${r.place}` : ''),
    r.file_id ? `پیوست: ${r.file_name}` : null,
    '', r.body || '(بدون متن)',
  ].filter((x) => x !== null).join('\n'));
  return '# گزارش‌های رسیده برای جزوه‌ها\n\n' +
    'متن‌ها را بچه‌ها نوشته‌اند؛ هر کدام باید با صدای کلاس مقایسه شود.\n\n' + parts.join('\n\n') + '\n';
}
