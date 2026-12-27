// ایجنت کامنت اینستاگرام SmartLife — با GitHub Actions هر ۵ دقیقه اجرا می‌شود.
// کامنت‌های همهٔ پست‌های پیج @smartlifetoolsdev را می‌خواند؛ اگر کامنت پاسخ مالک ندارد،
// یک پاسخ عمومی می‌فرستد و اگر نام صنف بود لینک صفحه را دایرکت می‌کند.
// بدون فایل وضعیت کار می‌کند: پاسخ‌داده‌شده بودن از خود اینستاگرام فهمیده می‌شود
// (در پاسخ‌های کامنت، is_owner)، پس با ری‌استارت یا خاموش شدن سرور چیزی از دست نمی‌رود.
//
// متغیرهای محیطی:
//   SOCIALAPI_API_KEY     (راز مخزن) کلید SocialAPI
//   SOCIALAPI_ACCOUNT_ID  (راز مخزن) شناسهٔ اکانت اینستاگرام در SocialAPI
//   SEND=0                فقط بررسی، بدون ارسال (پیش‌فرض: ارسال)

const BASE = 'https://api.social-api.ai/v1';
const SITE = 'https://smartlife-tools.pages.dev/';
const SEND = process.env.SEND !== '0';

const PUBLIC_REPLY = 'ممنون از کامنتت 🙏 اسم صنفت رو کامنت کن تا لینک صفحه رو برات دایرکت کنم.';
const PUBLIC_REPLY_DEFAULT = 'ممنون که کامنت کردی 🙏 اگر سوالی داری بپرس؛ اسم صنفت رو هم بنویس تا راهنماییت کنم.';
const DM_TEXT =
  'سلام! ممنون از کامنتت 🌿\n' +
  'این هم صفحهٔ «ابزار توسعه SmartLife»:\n' + SITE + '\n' +
  'صنفت رو انتخاب کن، سرویس‌های مناسبش رو ببین و متن درخواست رو کپی کن.\n' +
  'اگر صنفت توی لیست نبود، همین‌جا بنویس تا پیگیری کنم.';

const INDUSTRY_HINTS = [
  'پوشاک', 'کیف', 'کفش', 'لوازم خانگی', 'لوازم برقی', 'موبایل', 'گوشی', 'کامپیوتر', 'لپ تاپ',
  'فرش', 'مبلمان', 'مبل', 'سوپرمارکت', 'سوپر', 'خواربار', 'نان', 'قنادی', 'شیرینی', 'آبمیوه',
  'رستوران', 'کافه', 'فست', 'آرایش', 'سالن', 'آرایشگاه', 'لوازم یدکی', 'یدکی', 'لاستیک', 'روغن',
  'ابزار', 'یراق', 'ساختمان', 'مصالح', 'کاشی', 'سرامیک', 'رنگ', 'لوازم تحریر', 'تحریر', 'کتاب',
  'اسباب بازی', 'بازی', 'ورزشی', 'پوشاک ورزشی', 'عینک', 'ساعت', 'طلا', 'زرگری', 'جواهر',
  'لوازم آرایشی', 'آرایشی', 'بهداشتی', 'داروخانه', 'پزشکی', 'تجهیزات پزشکی', 'دام', 'لوازم دام',
  'کشاورزی', 'بذر', 'گل', 'گلخانه', 'ماهی', 'حیوانات', 'پت', 'لوازم اداری', 'اداری',
  'چاپ', 'تبلیغات', 'خدمات', 'تعمیر', 'تعمیرات', 'خشکشویی', 'قالیشویی', 'مهمانپذیر', 'هتل',
  'آموزش', 'آموزشگاه', 'مدرسه', 'پزشک', 'دندان', 'فیزیوتراپی', 'سالن زیبایی', 'پوست و مو',
];
const NEGATIVE = ['کلاهبرداری', 'دروغ', 'مزخرف', 'بی‌کیفیت', 'اسپم', 'پیج فیک', 'لطفا پول', 'وام فوری', 'سود تضمینی'];

const KEY = process.env.SOCIALAPI_API_KEY;
const ACC = process.env.SOCIALAPI_ACCOUNT_ID;
if (!KEY || !ACC) {
  console.error('SOCIALAPI_API_KEY / SOCIALAPI_ACCOUNT_ID تنظیم نشده است');
  process.exit(1);
}

async function api(method, path, body) {
  const r = await fetch(BASE + path, {
    method,
    headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let j = null;
  try { j = await r.json(); } catch (e) {}
  return { status: r.status, body: j || {} };
}

function looksLikeIndustry(text) {
  const t = (text || '').trim().toLowerCase();
  if (!t || t.length > 60) return false;
  return INDUSTRY_HINTS.some((w) => t.includes(w));
}
function isNegative(text) {
  const t = (text || '').toLowerCase();
  return NEGATIVE.some((w) => t.includes(w));
}
function clean(t) {
  return (t || '').replace(/\s+/g, ' ').trim().slice(0, 80);
}

async function listPosts() {
  const out = [];
  let cursor = null;
  for (let i = 0; i < 10; i++) {
    const q = `/inbox/comments?account_id=${encodeURIComponent(ACC)}&limit=50` +
      (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
    const { status, body } = await api('GET', q);
    if (status !== 200) { console.error('list posts failed', status, JSON.stringify(body).slice(0, 200)); break; }
    out.push(...(body.data || []));
    const pg = body.pagination || {};
    if (!pg.has_more) break;
    cursor = pg.next_cursor;
  }
  return out;
}

async function listComments(pid) {
  const out = [];
  let cursor = null;
  for (let i = 0; i < 20; i++) {
    const q = `/inbox/comments/${encodeURIComponent(pid)}?account_id=${encodeURIComponent(ACC)}&limit=100` +
      (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
    const { status, body } = await api('GET', q);
    if (status !== 200) break;
    out.push(...(body.data || []));
    const pg = body.pagination || {};
    if (!pg.has_more) break;
    cursor = pg.next_cursor;
  }
  return out;
}

async function ownerReplied(pid, cid) {
  const q = `/inbox/comments/${encodeURIComponent(pid)}/${encodeURIComponent(cid)}/replies?account_id=${encodeURIComponent(ACC)}`;
  const { status, body } = await api('GET', q);
  if (status !== 200) return false;
  return (body.data || []).some((r) => r && r.is_owner);
}

async function run() {
  const summary = { at: new Date().toISOString(), mode: SEND ? 'send' : 'dry', posts: 0, checked: 0, replied: [], skipped: [], errors: [] };
  const posts = await listPosts();
  summary.posts = posts.length;
  for (const p of posts) {
    if (!p || !p.id || !p.comment_count) continue;
    let comments = [];
    try { comments = await listComments(p.id); } catch (e) { summary.errors.push('list ' + p.id + ': ' + e); continue; }
    for (const c of comments) {
      const cid = c && c.id;
      if (!cid || c.is_owner || c.is_hidden || c.parent_id) continue;
      summary.checked++;
      const text = c.text || '';
      const who = c.author_username || c.author_name || '?';
      if (isNegative(text)) { summary.skipped.push({ who, text: clean(text), why: 'negative' }); continue; }
      if (await ownerReplied(p.id, cid)) continue;
      const wantDm = looksLikeIndustry(text);
      const pub = wantDm ? PUBLIC_REPLY : PUBLIC_REPLY_DEFAULT;
      const item = { who, text: clean(text), reply: pub, dm: false, ok: false, error: null };
      if (SEND) {
        const r = await api('POST', `/inbox/comments/${encodeURIComponent(p.id)}`, {
          account_id: ACC, comment_id: cid, text: pub,
        });
        if (r.status !== 200) {
          item.error = r.status + ' ' + JSON.stringify(r.body).slice(0, 200);
          summary.errors.push('reply ' + who + ': ' + item.error);
          summary.replied.push(item);
          continue;
        }
        item.ok = true;
        const caps = c.capabilities || {};
        if (wantDm && caps.can_private_reply !== false) {
          const d = await api('POST', `/inbox/comments/${encodeURIComponent(p.id)}/${encodeURIComponent(cid)}/private-reply`, {
            account_id: ACC, text: DM_TEXT,
          });
          item.dm = d.status === 200;
          if (d.status !== 200) item.error = 'dm ' + d.status + ' ' + JSON.stringify(d.body).slice(0, 120);
        }
      }
      summary.replied.push(item);
    }
  }
  return summary;
}

run().then((s) => {
  console.log('smartlife-comment-agent ' + JSON.stringify(s));
  if (s.errors.length) process.exitCode = 1;
}).catch((e) => {
  console.error('smartlife-comment-agent error', e && e.stack || e);
  process.exit(1);
});
