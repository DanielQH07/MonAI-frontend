// Kiểm tra chữ bị chèn (thử nghiệm) ngay trên trình duyệt, trên ảnh GỐC người dùng chọn.
// Không dùng bản JPEG đã nén gửi cho AI đọc: nén lại sẽ xóa dấu vết chỉnh sửa (nhiễu nền, viền chữ).
// Nếu máy chủ có Google Vision, lấy thêm vị trí từng từ để biết vùng nghi sửa là tên, số tài khoản hay số tiền.
import { analyzeTextConsistency, type Field, type OcrWord, type Report } from '../../shared/text-consistency';

export type EditCheck = { report: Report | null; crops: string[]; scaled: boolean; error?: string };
const MAX_PIXELS = 8e6;      // ảnh lớn hơn thì thu nhỏ (máy điện thoại yếu); dấu vết sẽ yếu đi
const VISION_SIDE = 2400;    // cạnh dài tối đa của ảnh gửi Google Vision (giữ request nhỏ khi đi qua proxy)
let boxesOff = false;        // máy chủ chưa cấu hình Google Vision: không hỏi lại

async function ocrWords(c: HTMLCanvasElement): Promise<OcrWord[] | null> {
  if (boxesOff) return null;
  const k = Math.min(1, VISION_SIDE / Math.max(c.width, c.height));
  const v = document.createElement('canvas'); v.width = Math.round(c.width * k); v.height = Math.round(c.height * k);
  v.getContext('2d')!.drawImage(c, 0, 0, v.width, v.height);
  try {
    const r = await fetch('/api/text-boxes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: v.toDataURL('image/jpeg', 0.92) }), signal: AbortSignal.timeout(20000) });
    if ([401, 404, 503].includes(r.status)) { boxesOff = true; return null; }
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j.words) ? j.words.map((w: OcrWord) => ({ text: String(w.text ?? ''), box: { x: w.box.x / k, y: w.box.y / k, w: w.box.w / k, h: w.box.h / k } })) : null;
  } catch { return null; }
}

/** Ảnh cắt quanh vùng nghi sửa, có khung đánh dấu, để người dùng tự nhìn. */
function crop(c: HTMLCanvasElement, b: { x: number; y: number; w: number; h: number }): string {
  const mx = Math.round(3 * b.h), my = Math.round(1.2 * b.h);
  const x0 = Math.max(0, b.x - mx), y0 = Math.max(0, b.y - my), x1 = Math.min(c.width, b.x + b.w + mx), y1 = Math.min(c.height, b.y + b.h + my);
  const s = Math.min(2, 560 / (x1 - x0));
  const o = document.createElement('canvas'); o.width = Math.round((x1 - x0) * s); o.height = Math.round((y1 - y0) * s);
  const g = o.getContext('2d')!; g.imageSmoothingEnabled = s < 1; g.drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, o.width, o.height);
  g.strokeStyle = '#b3261e'; g.lineWidth = 2; g.strokeRect((b.x - x0) * s - 3, (b.y - y0) * s - 3, b.w * s + 6, b.h * s + 6);
  return o.toDataURL('image/png');
}

export async function checkImageEdits(file: File): Promise<EditCheck> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bmp.width * bmp.height)));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.imageSmoothingEnabled = scale < 1; g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const img = g.getImageData(0, 0, c.width, c.height);
    const words = await ocrWords(c);
    await new Promise(r => setTimeout(r, 0)); // nhường luồng giao diện trước khi tính
    const report = analyzeTextConsistency({ width: img.width, height: img.height, data: img.data }, words);
    return { report, crops: report.flags.map(f => crop(c, f.box)), scaled: scale < 1 };
  } catch { return { report: null, crops: [], scaled: false, error: 'Chưa kiểm tra được ảnh này.' }; }
}

const FIELD: Record<Field, string> = { account: 'Số tài khoản', amount: 'Số tiền', name: 'Tên' };
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function editCheckHtml(items: { n: number; check: EditCheck }[]): string {
  if (!items.length) return '';
  const flagged = items.some(i => i.check.report?.flags.length);
  const rows = items.map(({ n, check }) => {
    const r = check.report;
    if (!r) return `<p>Ảnh ${n}: ${esc(check.error ?? 'Chưa kiểm tra được.')}</p>`;
    if (r.status === 'little_text') return `<p>Ảnh ${n}: Ít chữ, chưa so sánh được.</p>`;
    if (!r.flags.length) return `<p>Ảnh ${n}: Chưa thấy vùng chữ khác chữ xung quanh.${check.scaled ? ' Ảnh lớn đã được thu nhỏ khi kiểm tra.' : ''}</p>`;
    return `<p><b>Ảnh ${n}: ${r.flags.length} vùng chữ khác chữ xung quanh</b></p>` + r.flags.map((f, i) =>
      `<figure><img src="${check.crops[i]}" alt="Ảnh ${n}, vùng nghi bị sửa ${i + 1}"><figcaption>${f.field ? `<b>${FIELD[f.field]}${f.text ? `: ${esc(f.text)}` : ''}</b> · ` : f.text ? `<b>${esc(f.text)}</b> · ` : ''}${f.reasons.map(esc).join('; ')}</figcaption></figure>`).join('');
  }).join('');
  return `<div class="edit-box${flagged ? ' flagged' : ''}"><b class="edit-title">Kiểm tra chữ bị chèn <span>Thử nghiệm</span></b>${rows}<p class="edit-note">${flagged
    ? 'Vùng được khoanh có cỡ chữ, nét, viền hoặc nền khác phần còn lại, dấu hiệu thường gặp khi sửa bằng Canva hoặc công cụ AI. Đây chưa phải kết luận: chữ đậm, chữ màu, logo cũng có thể bị khoanh nhầm. Hãy kiểm tra giao dịch trong app ngân hàng của bạn.'
    : 'Không thấy dấu hiệu không có nghĩa là ảnh thật: ảnh đã chụp lại màn hình hoặc gửi qua Zalo thường mất dấu vết chỉnh sửa. Cách chắc nhất vẫn là kiểm tra giao dịch trong app ngân hàng.'}</p></div>`;
}
