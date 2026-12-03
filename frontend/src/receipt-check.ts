// Hiển thị kết quả kiểm tra biên lai: khớp với người nhận đã nhập ở bước 1 và các điểm vô lý (shared/receipt.ts).
import type { ReceiptReport } from '../../shared/receipt';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function receiptHtml(items: { n: number; report: ReceiptReport }[]): string {
  if (!items.length) return '';
  const bad = items.some(i => i.report.verdict === 'warn');
  const rows = items.map(({ n, report: r }) => {
    // Cảnh báo lên trước, rồi các mục khớp, cuối cùng là thông tin.
    const order = { warn: 0, ok: 1, info: 2 } as const;
    const list = [...r.checks].sort((a, b) => order[a.status] - order[b.status]).map(c => `<li class="${c.status}">${esc(c.text)}</li>`).join('');
    return `<p><b>Ảnh ${n}: ${r.verdict === 'warn' ? 'Có điểm không khớp hoặc vô lý' : 'Chưa thấy điểm không khớp'}</b></p>${list ? `<ul class="rc-fields">${list}</ul>` : ''}`;
  }).join('');
  return `<div class="edit-box${bad ? ' flagged' : ''}"><b class="edit-title">Kiểm tra biên lai với người nhận</b>${rows}<p class="edit-note">${bad
    ? 'Biên lai không ăn khớp với người nhận hoặc có chi tiết vô lý, dấu hiệu thường gặp ở biên lai bị sửa hoặc làm giả. Chưa thấy tiền vào tài khoản trong app ngân hàng thì đừng giao hàng, đừng hoàn tiền.'
    : 'Biên lai khớp chưa chắc là tiền đã chuyển thật. Hãy kiểm tra tiền đã vào tài khoản trong app ngân hàng.'}</p></div>`;
}
