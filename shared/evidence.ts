/**
 * Đọc dữ kiện quyết định trong bằng chứng người dùng cung cấp (tin nhắn, bản chép ảnh, phiếu thanh toán)
 * TRƯỚC khi che dữ liệu và gửi cho AI. Mọi so sánh số tài khoản và số tiền được làm bằng code ở đây.
 *
 * - accountsIn: số tài khoản đứng sau "STK/tài khoản" hoặc sau mã ngân hàng ("ACB 26384502709").
 * - amountsIn: số tiền kèm nhãn ("Tổng", "Đã cọc", "Còn lại", "Kỳ này"...) để phân biệt khoản phải trả với tổng đơn.
 * - missingFacts: trường quyết định có xuất hiện nhưng không đọc được đủ (bị cắt, lóa, "??").
 * - credentialRequest: câu đối phương trực tiếp đòi OTP/mật khẩu, có loại trừ câu phủ định ("Không gửi mã").
 */
import bankData from '../data/banks.json';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd');
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Mã ngân hàng viết hoa, đứng riêng (ACB, VCB, MBBank...). So khớp phân biệt hoa thường để tránh trùng chữ thường.
const BANK_CODES = (bankData.banks as { code: string }[]).map(b => b.code).filter(c => /^[A-Za-z][A-Za-z0-9]{1,14}$/.test(c));
const BANK = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${BANK_CODES.map(escapeRe).join('|')})(?![\p{L}\p{N}])`, 'gu');
const ACCOUNT_LABEL = /(?:stk|so tai khoan|tai khoan|tk)\s*[:\-]?\s*$/;
// Một dãy chữ số tài khoản, có thể lẫn khoảng trắng hoặc dấu chấm, có thể có "?" ở các vị trí không đọc được.
const ACCOUNT_RUN = /^\s*[:\-]?\s*(\d[\d .?-]{3,24}[\d?])/u;
const UNREADABLE_MARK = /\[(?:[^\]]*(?:cắt|cat|mờ|mo|lóa|loa|chói|choi|che|khuất|khuat|không rõ|khong ro)[^\]]*)\]/iu;

export interface AccountMention { digits: string; unreadable: number; index: number }

/** Số tài khoản đứng sau nhãn STK/tài khoản hoặc sau mã ngân hàng. unreadable = số chữ số không đọc được. */
export function accountsIn(text: string): AccountMention[] {
  const src = text.normalize('NFC');
  const found: AccountMention[] = [];
  const push = (start: number) => {
    const m = src.slice(start).match(ACCOUNT_RUN);
    if (!m) return;
    const raw = m[1];
    const digits = raw.replace(/[^\d?]/g, '');
    const known = digits.replace(/\?/g, '').length;
    if (known < 6 || digits.length > 19) return;
    // Dấu hiệu bị cắt hoặc lóa ngay sau dãy số cũng tính là chưa đọc đủ.
    const after = src.slice(start + m[0].length, start + m[0].length + 40);
    const marked = UNREADABLE_MARK.test(after) && !/\d/.test(after.split(/[\]|]/)[0]);
    const unreadable = (digits.match(/\?/g)?.length ?? 0) || (marked ? 1 : 0);
    if (!found.some(f => f.index === start)) found.push({ digits, unreadable, index: start });
  };
  for (const m of src.matchAll(BANK)) push(m.index! + m[0].length);
  const folded = fold(src);
  for (const m of folded.matchAll(/(?:stk|so tai khoan|tai khoan|tk)\s*[:\-]?\s*/g)) if (ACCOUNT_LABEL.test(folded.slice(0, m.index! + m[0].length))) push(m.index! + m[0].length);
  return found.sort((a, b) => a.index - b.index);
}

export type AmountRole = 'payable' | 'remaining' | 'total' | 'deposit';
export interface AmountMention { role: AmountRole; value: number | null; label: string; unreadable: boolean }

// Nhãn số tiền trên phiếu. Thứ tự quan trọng: nhãn dài đứng trước nhãn ngắn.
const AMOUNT_LABELS: [RegExp, AmountRole][] = [
  [/con phai tra|con lai|con thieu|so con lai/, 'remaining'],
  [/da coc|tien coc|dat coc|coc truoc/, 'deposit'],
  [/tong phai tra|tong thanh toan|can thanh toan|so tien|thanh toan|ky nay|hoc phi|phai tra/, 'payable'],
  [/tong cong|tong don|tong/, 'total'],
];
// Số tiền sau nhãn: "600.000", "1.500.000 đ", "450k", "1.?00.000 đ" (có chữ số không đọc được).
const AMOUNT_RUN = /^\s*[:\-]?\s*((?:\d|\?)[\d.,?]*)\s*(k|nghin|ngan|tr|trieu|d|dong|vnd)?(?![\p{L}\p{N}])/u;

/** Số tiền kèm vai trò, đọc theo từng đoạn ngăn bởi xuống dòng, "|" hoặc ";". */
export function amountsIn(text: string): AmountMention[] {
  const out: AmountMention[] = [];
  for (const part of fold(text.normalize('NFC')).split(/[\n|;]+/)) {
    for (const [re, role] of AMOUNT_LABELS) {
      const m = part.match(re);
      if (!m) continue;
      const rest = part.slice(m.index! + m[0].length);
      const a = rest.match(AMOUNT_RUN);
      if (!a || !/\d/.test(a[1])) break;
      const unreadable = a[1].includes('?') || UNREADABLE_MARK.test(rest.slice(0, 40));
      const grouped = /^\d{1,3}(?:[.,]\d{3})+$/.test(a[1]);
      const unit = { k: 1e3, nghin: 1e3, ngan: 1e3, tr: 1e6, trieu: 1e6 }[a[2] as string] ?? 1;
      // Không có đơn vị thì chỉ nhận số đã nhóm hàng nghìn ("600.000") để không nhầm với mã đơn hay số khác.
      const value = unreadable ? null : grouped ? Number(a[1].replace(/[.,]/g, '')) * unit : a[2] ? Number(a[1].replace(',', '.')) * unit : null;
      if (value !== null || unreadable) out.push({ role, value: value === null ? null : Math.round(value), label: m[0], unreadable });
      break;
    }
  }
  return out;
}

/** Khoản nên trả: ưu tiên "còn lại", sau đó khoản phải trả, cuối cùng là tổng (khi không có tiền cọc). */
export function payableAmount(list: AmountMention[]): AmountMention | undefined {
  const readable = list.filter(a => a.value !== null);
  return readable.find(a => a.role === 'remaining') ?? readable.find(a => a.role === 'payable')
    ?? (readable.some(a => a.role === 'deposit') ? undefined : readable.find(a => a.role === 'total'));
}

export type MissingField = 'account' | 'amount' | 'receipt_confirmation' | 'purpose';
export interface MissingFact { field: MissingField; question: string; detail: string }

/**
 * Trường quyết định có xuất hiện trong bằng chứng nhưng không đọc được đủ để đối chiếu.
 * Chỉ báo thiếu khi không có bản đọc rõ cùng loại (ví dụ ảnh mờ nhưng tin nhắn khác có ghi đủ số).
 */
export function missingFacts(text: string): MissingFact[] {
  const out: MissingFact[] = [];
  const accounts = accountsIn(text);
  const partial = accounts.filter(a => a.unreadable > 0);
  if (partial.length && !accounts.some(a => a.unreadable === 0)) {
    const n = partial[0].digits.match(/\?+$/)?.[0].length ?? 0;
    const where = n ? `${n} chữ số cuối` : 'một phần';
    out.push({ field: 'account', question: `Số tài khoản trong bằng chứng bị thiếu ${where}. Bạn nhập đủ số tài khoản người nhận đã gửi?`, detail: `Số tài khoản trong bằng chứng chưa đọc được ${where}: ${partial[0].digits}` });
  }
  const amounts = amountsIn(text);
  const blurred = amounts.find(a => a.unreadable && a.role !== 'deposit');
  if (blurred && !amounts.some(a => !a.unreadable && a.role === blurred.role)) {
    out.push({ field: 'amount', question: 'Số tiền trên phiếu chưa đọc rõ. Bạn nhập số tiền ghi trên phiếu?', detail: `Dòng “${blurred.label}” có chữ số không đọc được` });
  }
  return out;
}

// ---- Yêu cầu cung cấp OTP, mật khẩu ----
const CREDENTIAL = /\b(?:otp|ma otp|ma xac (?:thuc|nhan)|mat khau|ma pin|pin)\b/;
// Động từ yêu cầu đưa mã ra ngoài: đọc/gửi/cung cấp/nhập/báo/chụp mã, hoặc "mã ... cho mình/em/anh".
const HAND_OVER = /\b(?:doc|gui|cung cap|nhap|bao|chup|nhan tin|dua|cho xin|xin)\b[^.!?]{0,30}\b(?:ma|otp|mat khau|pin)\b|\b(?:ma|otp|mat khau|pin)\b[^.!?]{0,30}\bcho\s+(?:minh|em|anh|chi|toi|tui|tao|ben (?:em|anh|minh))\b|\b(?:doc|gui|cung cap|bao)\b[^.!?]{0,12}\bcho\s+(?:minh|em|anh|chi|toi|tui)\b/;
const NEGATION = /\b(?:khong|dung|cam|chua bao gio|tuyet doi khong|khong bao gio|khong nen|khong duoc|chang)\b/;
// Câu hỏi lại ("có phải gửi mã không?") không phải là yêu cầu.
const QUESTION = /\?\s*$|\b(?:co phai|phai khong|duoc khong|khong a|hay khong)\b/;

/** Câu có phải là yêu cầu trực tiếp đưa OTP/mật khẩu cho người khác không (đã loại câu phủ định và câu hỏi). */
export function credentialRequest(sentence: string): boolean {
  const s = fold(sentence);
  if (!CREDENTIAL.test(s) && !/\bma\b/.test(s)) return false;
  if (!HAND_OVER.test(s)) return false;
  // Chỉ nhận "mã" chung chung khi trong câu có chữ OTP/mật khẩu hoặc động từ "đọc mã ... cho".
  if (!CREDENTIAL.test(s) && !/\bdoc ma\b[^.!?]{0,20}\bcho\b/.test(s)) return false;
  const verb = s.search(/\b(?:doc|gui|cung cap|nhap|bao|chup|nhan tin|dua|xin)\b/);
  const before = verb >= 0 ? s.slice(0, verb) : s;
  if (NEGATION.test(before.slice(-25))) return false;
  if (QUESTION.test(s)) return false;
  return true;
}
