import { behaviorLabels, scenarioLabels, type AiTrace } from './conversation';
import { SAFE_CODES } from '../../shared/engine';

const escape = (s: string) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const reasons: Record<string,string> = {
  Timeout:'AI trả lời quá thời gian', Ungrounded:'AI báo nghi ngờ nhưng không có câu trích hợp lệ nên bị loại',
  InvalidOutput:'AI trả sai định dạng', UnmaskedInput:'Bản gửi còn dữ liệu chưa che', ProviderHTTP429:'Hết hạn mức của nhà cung cấp AI',
  ProviderNotConfigured:'Chưa cấu hình mô hình', HTTP401:'Cần đăng nhập lại',
};

/**
 * Mức bằng chứng do code suy ra từ dữ kiện kiểm được. Không dùng độ tự tin mô hình tự khai
 * vì con số đó chưa được hiệu chỉnh trên dữ liệu có nhãn.
 */
export function evidenceGrade(ruleCodes: string[], behaviors: (string | undefined)[]) {
  const mismatch = ruleCodes.some(c => c === 'ACCOUNT_MISMATCH' || c === 'AMOUNT_MISMATCH');
  if (ruleCodes.includes('ACCOUNT_MISMATCH') && behaviors.includes('change_account'))
    return { label:'Hai nguồn cùng chỉ ra', why:'Code thấy tài khoản không khớp, AI trích được câu yêu cầu đổi tài khoản.' };
  if (mismatch) return { label:'Dữ kiện đã đối chiếu', why:'Code so trực tiếp thông tin trong nội dung với lệnh chuyển. Phần đối chiếu này không phụ thuộc AI.' };
  if (behaviors.length) return { label:'Chỉ có AI nhận định', why:'Câu trích có thật trong nội dung, nhưng ý nghĩa của nó do AI đánh giá. Bạn hãy tự đọc lại.' };
  return ruleCodes.some(c => !SAFE_CODES.includes(c))
    ? { label:'Dựa trên quy tắc', why:'Tín hiệu đến từ quy tắc và lịch sử, AI không bổ sung bằng chứng.' }
    : { label:'Chưa đủ bằng chứng', why:'Không tìm thấy dấu hiệu rõ. Điều này không bảo đảm giao dịch không có rủi ro.' };
}

export function traceHtml(trace: AiTrace, ruleCodes: string[]) {
  const flagged = [...new Set(ruleCodes.filter(c => !SAFE_CODES.includes(c)))];
  const grade = evidenceGrade(ruleCodes, trace.status === 'ok' ? trace.evidence.map(e => e.behavior) : []);
  const step = (title: string, body: string) => `<li><b>${title}</b>${body}</li>`;
  const sent = (lines: string[]) => `<details><summary>Xem ${lines.length} dòng đã che được gửi đi</summary><pre>${escape(lines.join('\n'))}</pre></details>`;
  let steps = step('1. Code đối chiếu', `<p>${flagged.length ? 'Tín hiệu: ' + escape(flagged.join(', ')) : 'Không có tín hiệu cảnh báo.'}</p>`);
  let headline = 'AI chưa đọc nội dung';
  if (trace.status === 'off') steps += step('2. AI đọc nội dung', '<p>Không chạy, vì bạn chưa bật “Cho AI đọc các thông tin cá nhân”.</p>');
  else if (trace.status === 'invalid') steps += step('2. AI đọc nội dung', `<p>Không chạy. ${escape(trace.message)}</p>`);
  else if (trace.status === 'fallback') {
    headline = 'AI không trả được kết quả';
    steps += step('2. AI đọc nội dung', `<p>${escape(reasons[trace.reason] ?? 'Lỗi kết nối mô hình')} (<code>${escape(trace.reason)}</code>). Giữ nguyên kết quả quy tắc.</p>${sent(trace.sent)}`);
  } else {
    headline = `AI đã đọc ${trace.sent.length} dòng`;
    const rejected = Math.max(0, trace.proposed - trace.evidence.length);
    steps += step('2. AI đọc nội dung', `<p><code>${escape(trace.model)}</code>${trace.ms === null ? '' : ` · ${(trace.ms / 1000).toFixed(1)} giây`}${trace.cached ? ' · dùng lại kết quả trước' : ''}</p>${sent(trace.sent)}`);
    steps += step('3. AI nhận định', `<p>Kịch bản: ${escape(scenarioLabels[trace.scenario] ?? trace.scenario)}</p><p>${escape(trace.summary)}</p><p class="mm-note-line">Phần giải thích do AI viết, chưa được kiểm chứng.</p>${trace.kind === 'message' ? '<p class="mm-note-line">Với 1–2 tin, nhánh này còn thử nghiệm và hay báo nhầm.</p>' : ''}`);
    steps += step('4. Code kiểm câu trích', `<p>Giữ ${trace.evidence.length}/${trace.proposed} câu${rejected ? `, loại ${rejected} câu không đạt` : ''}.</p>` +
      trace.evidence.map(e => `<blockquote><span>${escape(behaviorLabels[e.behavior ?? 'other'] ?? behaviorLabels.other)}</span>“${escape(e.quote)}”<small>✓ Có nguyên văn ở dòng ${e.turnId} của đối phương</small></blockquote>`).join(''));
  }
  return `<section class="mm-trace" aria-label="Cách hệ thống đánh giá"><div class="mm-grade"><span>Mức bằng chứng</span><b>${grade.label}</b><p>${grade.why}</p></div><details><summary>${headline} · xem từng bước</summary><ol>${steps}</ol></details></section>`;
}
