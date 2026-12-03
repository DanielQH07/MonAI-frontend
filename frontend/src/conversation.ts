import { clip, createMasker } from '../../shared/money';
import { reviewTransferDialogue } from '../../shared/transfer-dialogue';
import type { Result } from '../../shared/engine';
import { credentialRequest } from '../../shared/evidence';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd');
/**
 * Mỗi nhãn hành vi AI gán cho một câu phải được chính câu đó chứng minh (giữ đúng nguồn).
 * Ví dụ "Em gửi lại phiếu, có QR ở góc dưới" không chứng minh việc đổi tài khoản, dù QR có lệch:
 * lệch QR đã do công cụ đối chiếu báo riêng. verifiedBehavior trả "other" cho nhãn không được chứng minh.
 * Câu khuyên can ("Không gửi mã", "đừng mở") không bao giờ là bằng chứng nguy hiểm.
 */
const ADVICE = /^(?:khong|dung|cam|tuyet doi khong|khong nen)\b|\b(?:dung|khong nen|dung co)\s+(?:mo|bam|gui|doc|cung cap|chuyen|nhan)\b|\bde nguyen\b|tu mo app|tu goi|qua kenh chinh thuc/;
export const isAdvice = (quote: string) => ADVICE.test(fold(quote).trim());
const BEHAVIOR_CHECK: Record<string, (quote: string) => boolean> = {
  credential_request: credentialRequest,
  change_account: q => /\b(?:doi|thay)\b[^.!?]{0,25}\b(?:tai khoan|stk|so|tk)\b|tai khoan (?:moi|khac)|stk (?:moi|khac)|chuyen sang (?:tai khoan|stk|so)|(?:chuyen|nhan) (?:vao|o) (?:tai khoan|stk) khac/.test(fold(q)),
};
export function verifiedBehavior(behavior: string | undefined, quote: string): string {
  const b = behavior ?? 'other';
  return BEHAVIOR_CHECK[b] && !BEHAVIOR_CHECK[b](quote) ? 'other' : b;
}

type Line = { text: string; bbox: { x0: number; x1: number; y0: number; y1: number }; confidence: number };
type Turn = { turnId: number; speaker: 'user' | 'other' | 'unknown'; text: string };
type Evidence = { turnId: number; quote: string; behavior?: string };
type Finding = { mode: 'model'; summary: string; scenario: string; evidence: Evidence[]; proposed?: number; model?: string; ms?: number };
/** Vết của một lần chạy: dữ liệu để người dùng thấy AI nhận gì, trả gì và code đã kiểm gì. */
export type AiTrace =
  | { status: 'off' }
  | { status: 'invalid'; message: string }
  | { status: 'fallback'; reason: string; sent: string[] }
  | { status: 'ok'; sent: string[]; model: string; ms: number | null; cached: boolean; scenario: string; summary: string; proposed: number; evidence: Evidence[]; kind: string };

export const behaviorLabels: Record<string,string> = {
  change_account:'Yêu cầu đổi tài khoản nhận', pressure:'Thúc ép thời gian', secrecy:'Ngăn bạn xác minh',
  payment_request:'Yêu cầu chuyển tiền', credential_request:'Xin mã OTP, mật khẩu hoặc giấy tờ', impersonation:'Tự xưng tổ chức hoặc người khác', other:'Câu cần bạn xác minh',
};
export const scenarioLabels: Record<string,string> = {
  none:'Chưa đủ dấu hiệu', impersonation:'Mạo danh', refund:'Hoàn tiền', phishing:'Lừa lấy thông tin', loan_fee:'Phí vay vốn',
  task_scam:'Việc làm nhiệm vụ', official_document:'Giấy tờ cơ quan', other:'Tình huống khác',
};

const speakerName = (speaker: Turn['speaker']) => speaker === 'user' ? 'Bạn' : speaker === 'other' ? 'Đối phương' : 'Chưa rõ';

export type Page = { lines: Line[]; width: number; text: string };

const labelled = (text: string) => text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  .map(line => /^(Bạn|Đối phương|Chưa rõ):/iu.test(line) ? line : 'Đối phương: ' + line);

function draftPage({ lines, width, text }: Page, documentMode: boolean): string[] {
  if (!lines.length || width <= 0) return labelled(text);
  const rows = lines.filter(l => !/^(?:đang hoạt động|nhập tin nhắn|\d{1,2}:?\d{2}(?:\s+[v/]+)?|\d{1,2} tháng \d{1,2})$/iu.test(l.text.trim()))
    .sort((a,b) => a.bbox.y0-b.bbox.y0);
  const draft: string[] = [];
  let prev: Line | undefined;
  for (const row of rows) {
    const {x0,x1,y0,y1} = row.bbox;
    const speaker = documentMode || x0 / width < .14 ? 'Đối phương' : x1/width > .84 && x0/width > .18 ? 'Bạn' : 'Chưa rõ';
    if (prev && Math.abs(prev.bbox.x0-x0)<(y1-y0)*.6 && y0-prev.bbox.y1>=0 && y0-prev.bbox.y1<(y1-y0)*.75)
      draft[draft.length-1]+=' '+row.text;
    else draft.push(speaker+': '+row.text);
    prev = row;
  }
  return draft;
}

export function createConversation(host: HTMLElement, invalidate: () => void, transferAmount: () => number = () => 0) {
  host.innerHTML = `<label class="mm-consent"><input type="checkbox" id="chat-consent"> <span><b>Cho AI đọc các thông tin cá nhân</b><small>Số tài khoản, điện thoại, mã và link được che. Số tiền đổi thành khoảng giá trị kèm việc có khớp lệnh chuyển không. Bản này gửi đến Azure OpenAI của Microsoft, có thể xử lý ngoài Việt Nam. Tên hoặc địa chỉ viết tự do có thể còn sót.</small></span></label>
    <details class="mm-review"><summary>Xem hoặc sửa bản gửi cho AI</summary>
    <p>Mỗi dòng là một tin. Dòng của bạn bắt đầu bằng “Bạn:”.</p>
    <textarea id="chat-turns" rows="6" maxlength="14000" aria-label="Tin nhắn theo thứ tự"></textarea>
    <pre id="chat-preview" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>
    <label for="chat-kind">Loại nội dung</label>
    <select id="chat-kind">
      <option value="auto">Tự nhận (tin nhắn hoặc hội thoại)</option>
      <option value="document">Giấy tờ, thông báo</option>
    </select></details>
    <p id="chat-status" role="status"></p>`;
  const get = <T extends HTMLElement>(id: string) => host.querySelector<T>('#' + id)!;
  const kind = get<HTMLSelectElement>('chat-kind');
  const editor = get<HTMLTextAreaElement>('chat-turns');
  const consent = get<HTMLInputElement>('chat-consent');
  const status = get('chat-status');
  let saved: { key: string; result: Finding } | undefined;

  function turns(): Turn[] {
    return editor.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((line, index) => {
      const prefix = line.match(/^(Bạn|Đối phương|Chưa rõ):\s*/iu);
      const speaker = prefix?.[1].toLowerCase() === 'bạn' ? 'user' :
        prefix?.[1].toLowerCase() === 'đối phương' ? 'other' : 'unknown';
      return { turnId: index + 1, speaker, text: line.slice(prefix?.[0].length ?? 0) };
    });
  }

  // Một bộ che cho cả đoạn, để cùng một số tiền mang cùng chữ cái ở mọi dòng.
  function maskedTurns(list = turns()): Turn[] {
    const mask = createMasker(transferAmount());
    return list.map(t => ({ ...t, text: clip(mask(t.text)) }));
  }
  const describe = (t: Turn) => `${t.turnId}. ${speakerName(t.speaker)}: ${t.text}`;
  function preview() { get('chat-preview').textContent = maskedTurns().map(describe).join('\n'); }

  function refresh() {
    preview();
    consent.checked = false;
    status.textContent = '';
    invalidate();
  }
  editor.addEventListener('input', refresh);
  kind.addEventListener('change', () => {
    consent.checked = false;
    saved = undefined;
    invalidate();
  });
  consent.addEventListener('change', invalidate);

  return {
    /** Đồng bộ từ ô nội dung chính. Không cắt bớt dòng, vì bộ quy tắc cũng đọc bản này khi bật AI. */
    setText(value: string) {
      editor.value = labelled(value).join('\n');
      refresh();
    },
    /** Mỗi ảnh một trang; người nói được đoán theo vị trí trong ảnh đó. Trang không có tọa độ thì tính là của đối phương. */
    setPages(pages: Page[]) {
      saved = undefined;
      editor.value = pages.flatMap(page => draftPage(page, kind.value === 'document')).join('\n');
      refresh();
      status.textContent = 'Nếu AI nhầm bên nói hoặc chữ số, mở “Xem hoặc sửa bản gửi cho AI”.';
    },
    clear() {
      kind.value = 'auto';
      saved = undefined;
      editor.value = '';
      refresh();
    },
    consented() { return consent.checked; },
    /** Các dòng hội thoại đã che dữ liệu, dùng cho tính năng dự đoán bước tiếp theo. Chưa đồng ý cho AI đọc thì trả về []. */
    maskedForAI(): Turn[] { return consent.checked ? maskedTurns(turns().slice(0, 40)) : []; },
    /** Gọi khi số tiền đổi, để bản xem trước nêu đúng việc khớp lệnh chuyển. */
    preview,
    confirmedText() {
      if (!consent.checked || !turns().length) return null;
      // Quy tắc đọc cả dòng chưa rõ bên nói để không bỏ mất số tài khoản; AI chỉ được trích dòng của đối phương.
      return turns().filter(t => t.speaker !== 'user').map(t => t.text).join('\n');
    },
    phone() {
      if (!consent.checked) return '';
      const match = turns().filter(t => t.speaker === 'other').map(t => t.text)
        .join('\n').match(/(?:sđt|số điện thoại|hotline)\s*[:：]?\s*(\+?\d[\d .-]{7,14}\d)/iu);
      return match?.[1] ?? '';
    },
    review(result: Result) { reviewTransferDialogue(result, turns()); },
    async enrich(result: Result): Promise<AiTrace> {
      if (!consent.checked) return { status: 'off' };
      const raw = turns();
      const type = kind.value === 'document' ? 'document' : raw.length <= 2 ? 'message' : 'chat';
      if (!raw.length || raw.length > 40 || !raw.some(t => t.speaker === 'other'))
        return { status: 'invalid', message: 'AI cần 1–40 dòng và ít nhất một dòng của đối phương.' };
      const masked = maskedTurns(raw);
      const sent = masked.map(describe);
      const signals = [...new Set(result.signals.map(s => s.code))];
      const key = JSON.stringify([type, masked, signals]);
      const cached = saved?.key === key;
      let finding = cached ? saved!.result : undefined;
      if (!finding) {
        try {
          const response = await fetch('/api/conversation', {
            method:'POST', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(25000),
            body:JSON.stringify({kind:type, turns:masked, summary:'', signals}),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || data.mode !== 'model') return { status: 'fallback', reason: data.reason || 'HTTP' + response.status, sent };
          finding = data as Finding;
          saved = { key, result: finding };
        } catch { return { status: 'fallback', reason: 'Timeout', sent }; }
      }
      // Kiểm lại ở trình duyệt: câu trích phải nằm nguyên văn trong dòng của đối phương.
      const evidence = finding.scenario === 'none' ? [] : finding.evidence.filter(e =>
        masked.some(t => t.turnId === e.turnId && t.speaker === 'other' && t.text.includes(e.quote)));
      // Bỏ câu mà nhãn AI gán không được chính câu chứng minh, và câu khuyên can: không dùng làm lý do hay để nâng mức.
      const checked = evidence.map(e => ({ ...e, behavior: verifiedBehavior(e.behavior, e.quote), claimed: e.behavior ?? 'other' }))
        .filter(e => !isAdvice(e.quote) && (e.behavior === e.claimed || e.claimed === 'other'));
      if (checked.length) {
        // Bằng chứng đủ mạnh (đối phương trực tiếp đòi OTP/mật khẩu, đã qua kiểm tra người nói, hành động và phủ định)
        // được nâng thẳng lên Tạm dừng. Các bằng chứng khác chỉ nâng tới mức Xác minh như trước.
        const credential = checked.find(e => e.behavior === 'credential_request');
        if (credential) { result.intervention = 'pause'; result.level = 'danger'; }
        else {
          if (result.level === 'low' || result.level === 'unknown') result.level = 'review';
          if (result.intervention === 'none' || result.intervention === 'info') result.intervention = 'verify';
        }
        for (const {turnId,quote,behavior} of checked) result.signals.push({
          code: behavior === 'credential_request' ? 'CREDENTIAL_REQUEST' : 'CONVERSATION_REVIEW',
          title: behaviorLabels[behavior] ?? behaviorLabels.other,
          detail:quote, source:`AI trích · dòng ${turnId} của đối phương · đã che dữ liệu${behavior === 'credential_request' ? ' · code đã kiểm câu không phủ định' : ''}`,
        });
      }
      return { status:'ok', sent, kind:type, cached, model: finding.model ?? 'không rõ', ms: finding.ms ?? null,
        scenario: finding.scenario, summary: finding.summary, proposed: finding.proposed ?? finding.evidence.length, evidence: checked };
    },
  };
}
