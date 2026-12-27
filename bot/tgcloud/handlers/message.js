import { api, cache, kv, InputFile } from 'sdk';
import { parsePlace, placeLabel } from '../lib/place.js';
import { saveReport, openReports, markDone, reportsToText } from '../lib/reports.js';

const PLACE_TTL = 6 * 3600;
const MAX_PER_HOUR = 40;

const HELP = 'سلام 👋 این ربات اشتباه‌های جزوه‌های MBA را جمع می‌کند.\n\n' +
  'بنویس کدام درس و جلسه، چه چیزی اشتباه است و درستش چیست. عکس، ویس و فایل هم می‌شود فرستاد.\n\n' +
  'راحت‌تر: در سایت، پایین همان صفحه دکمه‌ی «گزارش اشتباه» را بزن تا ربات خودش بداند کجا را می‌گویی.\n\n' +
  'اسم و آیدی تو ذخیره نمی‌شود.';

function attachment(m) {
  if (m.photo?.length) return { id: m.photo.at(-1).file_id, name: 'عکس' };
  if (m.voice) return { id: m.voice.file_id, name: 'ویس' };
  if (m.document) return { id: m.document.file_id, name: m.document.file_name || 'فایل' };
  if (m.audio) return { id: m.audio.file_id, name: m.audio.file_name || 'صدا' };
  if (m.video) return { id: m.video.file_id, name: m.video.file_name || 'ویدیو' };
  if (m.video_note) return { id: m.video_note.file_id, name: 'ویدیوی گرد' };
  return null;
}

async function start(chatId, payload, say) {
  if (payload.startsWith('own-')) {
    const code = await kv.get('owner_code', { consistent: true });
    if (!code || payload.slice(4) !== code) return say(HELP);
    await kv.set('owner', chatId);
    await kv.delete('owner_code');
    return say('از این به بعد گزارش‌ها دست توست ✅\n\n/reports فایل همه‌ی گزارش‌های باز را می‌فرستد.');
  }
  const p = parsePlace(payload);
  if (!p) {
    await kv.delete(`place:${chatId}`);
    return say(HELP);
  }
  await kv.set(`place:${chatId}`, p, { ttl: PLACE_TTL });
  const ask = p.kind === 'src'
    ? 'منبعی که داری را همین‌جا بفرست (فایل، لینک یا اسمش).'
    : 'بنویس چه چیزی اشتباه است و درستش چیست.';
  return say(`📍 ${placeLabel(p.place)}\n\n${ask}\n\nاگر در سایت متنی نوشته‌ای، پیام آماده کپی شده: همین‌جا بچسبان و بفرست.\n\nاسم و آیدی تو ذخیره نمی‌شود.`);
}

async function sendReports(chatId, say) {
  const rows = await openReports();
  if (!rows.length) return say('گزارش بازی نیست.');
  const bytes = new TextEncoder().encode(reportsToText(rows));
  const last = rows.at(-1).id;
  return api.sendDocument({
    chat_id: chatId,
    document: new InputFile(bytes, 'reports.txt', { type: 'text/plain' }),
    caption: `${rows.length} گزارش باز. وقتی اصلاح شدند، بفرست:\n/done ${last}`,
  });
}

export default async function (message, ctx) {
  if (message.chat.type !== 'private') return;
  const chatId = message.chat.id;
  const say = (text) => api.sendMessage({ chat_id: chatId, text });
  const text = (message.text ?? message.caption ?? '').trim();

  const cmd = /^\/(\w+)(?:\s+(\S+))?/.exec(message.text ?? '');
  if (cmd) {
    if (cmd[1] === 'start') return start(chatId, cmd[2] || '', say);
    if ((cmd[1] === 'reports' || cmd[1] === 'done') && await kv.get('owner') === chatId) {
      if (cmd[1] === 'reports') return sendReports(chatId, say);
      const upTo = Number(cmd[2]);
      if (!Number.isInteger(upTo) || upTo < 1) return say('شماره‌ی آخرین گزارش اصلاح‌شده را هم بنویس، مثل /done 12');
      const ids = (await openReports()).map((r) => r.id).filter((id) => id <= upTo);
      return say(`${await markDone(ids, message.date)} گزارش بسته شد.`);
    }
    return say(HELP);
  }

  const file = attachment(message);
  if (!text && !file) return say('این نوع پیام را نمی‌توانم ثبت کنم. لطفاً متن، عکس، ویس یا فایل بفرست.');
  if (await cache.incr(`flood:${chatId}`, 1, { ttl: 3600 }) > MAX_PER_HOUR) {
    return say('خیلی پیام فرستادی 🙂 یک ساعت دیگر دوباره بفرست. این پیام ثبت نشد.');
  }

  const p = await kv.get(`place:${chatId}`);
  const id = await saveReport({
    updateId: ctx.update.update_id,
    createdAt: message.date,
    kind: p?.kind ?? 'err',
    place: p?.place ?? null,
    body: text,
    fileId: file?.id ?? null,
    fileName: file?.name ?? null,
  });
  return say(`ثبت شد ✅ شماره‌ی ${id}` + (p ? `\n📍 ${placeLabel(p.place)}` : '') + '\n\nمرسی! اگر چیز دیگری هم هست، بفرست.');
}
