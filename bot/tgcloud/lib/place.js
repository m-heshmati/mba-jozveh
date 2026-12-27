// سایت جای گزارش را در لینک ربات می‌گذارد: <err|src>-<course>-<page>[-<heading id>]
const COURSES = {
  decision: 'تصمیم‌گیری برای مدیران',
  theory: 'نظریه‌های سازمان و مدیریت',
  marketing: 'مدیریت بازاریابی',
  strategic: 'مدیریت استراتژیک',
  site: 'صفحه‌های عمومی سایت',
};
const PAGES = {
  index: 'صفحه‌ی اول',
  concepts: 'واژه‌نامه',
  review: 'مرور برای امتحان',
  info: 'اطلاعات درس',
  resources: 'منابع',
  guide: 'راهنما',
};

export function parsePlace(payload) {
  const m = /^(err|src)-([a-z]+)-([a-z0-9]+)(?:-([\w-]+))?$/.exec(payload || '');
  if (!m || !Object.hasOwn(COURSES, m[2])) return null;
  const session = /^s(\d{2})$/.exec(m[3]);
  if (!session && !Object.hasOwn(PAGES, m[3])) return null;
  return { kind: m[1], place: [m[2], m[3], m[4]].filter(Boolean).join('-') };
}

export function placeLabel(place) {
  if (!place) return 'صفحه مشخص نیست';
  const [course, page] = place.split('-');
  const session = /^s(\d{2})$/.exec(page);
  const name = session ? 'جلسه ' + Number(session[1]).toLocaleString('fa-IR') : PAGES[page];
  return `${COURSES[course]}، ${name}`;
}
