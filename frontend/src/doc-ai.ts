// Kiểm tra ngầm cho ảnh hóa đơn, biên lai và ảnh chụp bài viết: ảnh có do AI tạo không (Sightengine),
// tra web đơn vị phát hành trên hóa đơn, hoặc tra web nội dung bài viết và chỉ ra điểm phi thực tế (model Groq có tìm kiếm web).
// Dịch vụ nào chưa được cấu hình trên máy chủ thì bỏ qua lặng lẽ, không hiện gì.
import { extractOrgFields, isBusinessDoc } from '../../shared/org-fields';

export type OrgResult = { verdict: 'khop' | 'khong_khop' | 'khong_ro'; fields: { field: string; value: string; result: string; note: string }[]; sources: { url: string; title: string }[] };
export type PostResult = { topic: string; verdict: 'dang_ngo' | 'can_than' | 'chua_thay'; signs: { kind: string; note: string }[]; sources: { url: string; title: string }[] };
export type DocAi = { ai: number | null; aiError?: string; org: OrgResult | null; orgError?: string; post?: PostResult | null; postError?: string };
let aiOff = false, orgOff = false;

async function aiScore(file: File): Promise<{ score: number | null; error?: string }> {
  if (aiOff) return { score: null };
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  const r = await fetch('/api/ai-image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: c.toDataURL('image/jpeg', 0.92) }), signal: AbortSignal.timeout(20000) });
  if ([401, 404, 503].includes(r.status)) { aiOff = true; return { score: null }; }
  const d = await r.json().catch(() => ({}));
  return r.ok && typeof d.score === 'number' ? { score: d.score } : { score: null, error: d.error || 'Chưa kiểm tra được ảnh AI.' };
}
async function orgCheck(text: string): Promise<{ org: OrgResult | null; error?: string }> {
  const f = extractOrgFields(text);
  if (orgOff || !isBusinessDoc(f)) return { org: null };
  const r = await fetch('/api/org-lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f), signal: AbortSignal.timeout(90000) });
  if ([401, 404, 503].includes(r.status)) { orgOff = true; return { org: null }; }
  const d = await r.json().catch(() => ({}));
  return r.ok && d.verdict ? { org: d as OrgResult } : { org: null, error: d.error || 'Chưa tra cứu được trên web.' };
}

async function postCheck(text: string): Promise<{ post: PostResult | null; error?: string }> {
  // Bỏ nhãn "Đối phương:" do bước đọc ảnh thêm vào; chỉ gửi chữ của bài viết.
  const body = text.split('\n').map(l => l.replace(/^(Đối phương|Bạn):\s*(\[[^\]]*\]\s*)?/, '')).join('\n').trim();
  if (orgOff || body.length < 20) return { post: null };
  const r = await fetch('/api/post-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: body.slice(0, 2500) }), signal: AbortSignal.timeout(90000) });
  if ([401, 404, 503].includes(r.status)) { orgOff = true; return { post: null }; }
  const d = await r.json().catch(() => ({}));
  return r.ok && d.verdict ? { post: d as PostResult } : { post: null, error: d.error || 'Chưa tra cứu được trên web.' };
}

/** kind: 'document' (hóa đơn, biên lai) hoặc 'post' (bài viết, thông báo, tin tuyển dụng). */
export async function runDocAi(file: File, text: string, kind = 'document'): Promise<DocAi> {
  const failWeb = () => ({ org: null, post: null, error: 'Chưa tra cứu được trên web.' });
  const [a, w] = await Promise.all([
    aiScore(file).catch(() => ({ score: null, error: 'Chưa kiểm tra được ảnh AI.' })),
    kind === 'post' ? postCheck(text).then(x => ({ org: null, post: x.post, error: x.error })).catch(failWeb) : orgCheck(text).then(x => ({ org: x.org, post: null, error: x.error })).catch(failWeb),
  ]);
  return { ai: a.score, aiError: a.error, org: w.org, orgError: kind === 'post' ? undefined : w.error, post: w.post, postError: kind === 'post' ? w.error : undefined };
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const FIELD: Record<string, string> = { ten_don_vi: 'Tên đơn vị', ma_so_thue: 'Mã số thuế', hotline: 'Hotline' };
const POST_HEAD: Record<string, string> = { dang_ngo: 'Bài viết có dấu hiệu giả mạo hoặc sai sự thật', can_than: 'Bài viết có điểm phi thực tế, cần cẩn thận', chua_thay: 'Chưa thấy dấu hiệu bất thường trong bài viết' };
const TOPIC: Record<string, string> = { tuyen_dung: 'Tin tuyển dụng', trung_thuong: 'Thông báo trúng thưởng', tin_tuc: 'Tin tức', ban_hang: 'Bán hàng', tu_thien: 'Kêu gọi từ thiện' };
const SIGN: Record<string, string> = { mao_danh: 'Mạo danh: ', khong_khop: 'Không khớp: ', phi_thuc_te: 'Phi thực tế: ', khop: 'Khớp: ', khong_ro: 'Chưa rõ: ' };
const RES: Record<string, string> = { khop: 'khớp', khong_khop: 'không khớp', khong_ro: 'chưa xác minh được' };

export function docAiHtml(items: { n: number; r: DocAi }[]): string {
  const shown = items.filter(i => i.r.ai != null || i.r.org || i.r.post || i.r.aiError || i.r.orgError || i.r.postError);
  if (!shown.length) return '';
  const bad = shown.some(i => (i.r.ai ?? 0) >= 0.85 || i.r.org?.verdict === 'khong_khop' || i.r.post?.verdict === 'dang_ngo' || i.r.post?.verdict === 'can_than');
  const rows = shown.map(({ n, r }) => {
    const li: string[] = [];
    if (r.ai != null) {
      const pct = Math.round(r.ai * 100);
      li.push(r.ai >= 0.85 ? `<li class="warn">Khả năng cao ảnh do AI tạo (${pct}%).</li>` : r.ai >= 0.5 ? `<li class="info">Có thể ảnh do AI tạo hoặc chỉnh sửa (${pct}%).</li>` : `<li class="ok">Chưa thấy dấu hiệu ảnh do AI tạo (${pct}%).</li>`);
    } else if (r.aiError) li.push(`<li class="info">${esc(r.aiError)}</li>`);
    if (r.org) {
      for (const f of r.org.fields) li.push(`<li class="${f.result === 'khop' ? 'ok' : f.result === 'khong_khop' ? 'warn' : 'info'}">${FIELD[f.field] ?? 'Thông tin'}${f.value ? ` (${esc(f.value)})` : ''}: ${RES[f.result]}${f.note ? `. ${esc(f.note)}` : ''}</li>`);
      if (!r.org.fields.length) li.push('<li class="info">Chưa xác minh được thông tin đơn vị trên web.</li>');
    } else if (r.orgError) li.push(`<li class="info">${esc(r.orgError)}</li>`);
    if (r.post) {
      li.unshift(`<li class="${r.post.verdict === 'chua_thay' ? 'ok' : 'warn'}"><b>${POST_HEAD[r.post.verdict]}</b>${TOPIC[r.post.topic] ? ` · ${TOPIC[r.post.topic]}` : ''}</li>`);
      const order: Record<string, number> = { mao_danh: 0, khong_khop: 1, phi_thuc_te: 2, khop: 3, khong_ro: 4 };
      for (const x of [...r.post.signs].sort((a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9))) li.push(`<li class="${x.kind === 'khop' ? 'ok' : x.kind === 'khong_ro' ? 'info' : 'warn'}">${SIGN[x.kind] ?? ''}${esc(x.note)}</li>`);
    } else if (r.postError) li.push(`<li class="info">${esc(r.postError)}</li>`);
    const srcList = r.org?.sources.length ? r.org.sources : r.post?.sources ?? [];
    const src = srcList.length ? `<p class="edit-note">Nguồn tra cứu: ${srcList.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(s.title || new URL(s.url).hostname)}</a>`).join(' · ')}</p>` : '';
    return `<p><b>Ảnh ${n}</b></p><ul class="rc-fields">${li.join('')}</ul>${src}`;
  }).join('');
  return `<div class="edit-box${bad ? ' flagged' : ''}"><b class="edit-title">Ảnh AI và đối chiếu thông tin trên web <span>Thử nghiệm</span></b>${rows}<p class="edit-note">${bad
    ? 'Có dấu hiệu ảnh do AI tạo, thông tin không khớp nguồn chính thức hoặc hứa hẹn phi thực tế. Đừng chuyển tiền, đóng phí hay gửi thông tin cá nhân; tự tìm trang chính thức của tổ chức rồi liên hệ hỏi.'
    : 'Kết quả do dịch vụ AI và tìm kiếm web đưa ra, có thể sai. Phát hiện ảnh AI kém chính xác với ảnh chụp lại màn hình hoặc chỉ sửa một phần nhỏ.'}</p></div>`;
}
