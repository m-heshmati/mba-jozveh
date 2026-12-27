import { api, kv } from 'sdk';
import { openReports, markDone } from '../lib/reports.js';

// فقط با کلید ربات و از خط فرمان اجرا می‌شود: npx tgcloud run tasks/owner "{ action: 'list' }"
export default async function (input) {
  switch (input.action) {
    case 'list':
      return openReports(input.after ?? 0, 100);
    case 'done':
      return { closed: await markDone(input.ids, Math.floor(Date.now() / 1000)) };
    case 'file': {
      const bytes = await api.getFileContent(input.fileId);
      let s = '';
      for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return { base64: btoa(s) };
    }
    case 'ownerCode': // بعدش صاحب ربات t.me/<bot>?start=own-<code> را باز می‌کند
      await kv.set('owner_code', input.code, { ttl: 7 * 86400 });
      return { ok: true };
    default:
      throw new Error('unknown action');
  }
}
