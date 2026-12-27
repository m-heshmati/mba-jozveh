// کد ربات را با یک نسخه‌ی ساده‌ی محلی از sdk اجرا می‌کند (sqlite در حافظه).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SDK = `
import { DatabaseSync } from 'node:sqlite';
const d = new DatabaseSync(':memory:');
d.exec('CREATE TABLE reports (id INTEGER PRIMARY KEY AUTOINCREMENT, update_id INTEGER NOT NULL UNIQUE, created_at INTEGER NOT NULL, kind TEXT NOT NULL, place TEXT, body TEXT NOT NULL, file_id TEXT, file_name TEXT, done_at INTEGER)');
export const db = {
  run: async (q, p = {}) => ({ rowsAffected: Number(d.prepare(q).run(p).changes) }),
  all: async (q, p = {}) => d.prepare(q).all(p).map((r) => ({ ...r })),
  get: async (q, p = {}) => { const r = d.prepare(q).get(p); return r ? { ...r } : null; },
};
const store = () => { const m = new Map(); return {
  get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); return true; },
  delete: async (k) => m.delete(k), incr: async (k, n) => { m.set(k, (m.get(k) ?? 0) + n); return m.get(k); } }; };
export const kv = store(), cache = store();
export const sent = [];
export const api = { sendMessage: async (p) => { sent.push(p); }, sendDocument: async (p) => { sent.push(p); } };
export class InputFile { constructor(bytes, name) { this.text = new TextDecoder().decode(bytes); this.name = name; } }
`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-'));
fs.cpSync(path.join(import.meta.dirname, '../tgcloud'), dir, { recursive: true });
fs.mkdirSync(path.join(dir, 'node_modules/sdk'), { recursive: true });
fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
fs.writeFileSync(path.join(dir, 'node_modules/sdk/package.json'), '{"type":"module","main":"index.js"}');
fs.writeFileSync(path.join(dir, 'node_modules/sdk/index.js'), SDK);
const load = (f) => import(pathToFileURL(path.join(dir, f)));
const { sent } = await load('node_modules/sdk/index.js');
const handler = (await load('handlers/message.js')).default;
const owner = (await load('tasks/owner.js')).default;

let update = 0;
async function send(msg, { chat = 1, type = 'private', updateId = ++update } = {}) {
  sent.length = 0;
  const m = typeof msg === 'string' ? { text: msg } : msg;
  await handler({ date: 1800000000, chat: { id: chat, type }, ...m }, { update: { update_id: updateId } });
  return sent[0];
}

test('گزارش با جای صفحه ثبت می‌شود', async () => {
  assert.match((await send('/start err-decision-s03-s3-h12')).text, /تصمیم‌گیری برای مدیران، جلسه ۳/);
  assert.match((await send('لغت اشتباه است')).text, /ثبت شد ✅ شماره‌ی 1/);
  const [r] = await owner({ action: 'list' });
  assert.equal(r.place, 'decision-s03-s3-h12');
  assert.equal(r.body, 'لغت اشتباه است');
  assert.ok(!('chat_id' in r));
});

test('تحویل دوباره‌ی یک پیام، گزارش تکراری نمی‌سازد', async () => {
  await send('الف', { chat: 2, updateId: 500 });
  await send('الف', { chat: 2, updateId: 500 });
  assert.equal((await owner({ action: 'list' })).filter((r) => r.body === 'الف').length, 1);
});

test('لینک نامعتبر، گروه و استیکر چیزی ثبت نمی‌کنند', async () => {
  const before = (await owner({ action: 'list' })).length;
  assert.match((await send('/start err-constructor-s01')).text, /سلام/);
  assert.match((await send('/start err-decision-toString')).text, /سلام/);
  assert.equal(await send('سلام', { type: 'group' }), undefined);
  assert.match((await send({ sticker: {} })).text, /نمی‌توانم/);
  assert.equal((await owner({ action: 'list' })).length, before);
});

test('عکس با توضیح ثبت می‌شود', async () => {
  await send({ photo: [{ file_id: 'small' }, { file_id: 'big' }], caption: 'این جدول' }, { chat: 3 });
  const r = (await owner({ action: 'list' })).at(-1);
  assert.equal(r.file_id, 'big');
  assert.equal(r.body, 'این جدول');
});

test('فقط صاحب ربات گزارش‌ها را می‌گیرد', async () => {
  assert.match((await send('/reports', { chat: 9 })).text, /سلام/);
  assert.match((await send('/start own-abc', { chat: 9 })).text, /سلام/);
  await owner({ action: 'ownerCode', code: 'abc' });
  await send('/start own-wrong', { chat: 9 });
  assert.match((await send('/reports', { chat: 9 })).text, /سلام/);
  await send('/start own-abc', { chat: 7 });
  assert.match((await send('/start own-abc', { chat: 9 })).text, /سلام/); // کد یک‌بارمصرف است
  const doc = await send('/reports', { chat: 7 });
  assert.match(doc.document.text, /لغت اشتباه است/);
  const last = Number(/\/done (\d+)/.exec(doc.caption)[1]);
  await send('گزارش تازه', { chat: 2 });
  assert.match((await send(`/done ${last}`, { chat: 7 })).text, /3 گزارش بسته شد/);
  assert.deepEqual((await owner({ action: 'list' })).map((r) => r.body), ['گزارش تازه']);
});

test('سیل پیام محدود می‌شود', async () => {
  let r;
  for (let i = 0; i < 41; i++) r = await send('x', { chat: 5 });
  assert.match(r.text, /ثبت نشد/);
});
