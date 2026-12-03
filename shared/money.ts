/**
 * Đọc số tiền viết kiểu tiếng Việt và che dữ liệu trước khi gửi cho AI.
 * Dùng chung cho bộ quy tắc và bước che để hai bên hiểu số tiền giống nhau.
 */
export type Amount = { start: number; end: number; value: number };

const MILLION = 1_000_000;
const UNITS: Record<string, number> = {
  'đ':1, 'd':1, '₫':1, 'vnd':1, 'vnđ':1, 'đồng':1, 'dong':1,
  'k':1000, 'nghìn':1000, 'nghin':1000, 'ngàn':1000, 'ngan':1000,
  'tr':MILLION, 'triệu':MILLION, 'trieu':MILLION, 'củ':MILLION,
  'tỷ':1000*MILLION, 'tỉ':1000*MILLION, 'ty':1000*MILLION,
};
// Đơn vị dài đứng trước để "triệu" không bị đọc thành "tr".
const UNIT = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|');
const GROUPED = String.raw`\d{1,3}(?:[.,]\d{3})+`;
const PLAIN = String.raw`\d{1,12}(?:[.,]\d{1,2})?`;
const END = String.raw`(?![\p{L}\p{N}])`;
// Chỉ là số tiền khi có đơn vị rõ ràng. Phần đuôi viết liền: "3tr5", "3tr500", "3tr500k".
const MONEY = new RegExp(
  String.raw`(?<![\p{L}\p{N}]|\d[.,])(${GROUPED}|${PLAIN})\s?(${UNIT})(?:(\d{1,3})(?:k|đ)?${END}|${END})`, 'giu');
// Số đứng ngay sau các chữ này là mã định danh, không phải tiền.
const IDENTIFIER = /(?:stk|số tài khoản|so tai khoan|tài khoản số|otp|mã otp|mã xác nhận|mã xác thực|cccd|cmnd|sđt|số điện thoại|hotline)(?:\s+(?:là|la|của tôi))?\s*[:：#-]?\s*$/iu;

export function findAmounts(text: string): Amount[] {
  const found: Amount[] = [];
  for (const m of text.matchAll(MONEY)) {
    const [whole, digits, rawUnit, tail] = m;
    const unit = UNITS[rawUnit.toLowerCase()];
    // Số tiền không bắt đầu bằng số 0 (trừ "0,5 triệu"); số điện thoại và nhiều số tài khoản thì có.
    if (/^0(?![.,]\d)/.test(digits) || IDENTIFIER.test(text.slice(0, m.index))) continue;
    const grouped = new RegExp(`^${GROUPED}$`).test(digits);
    const plainLength = digits.split(/[.,]/)[0].length;
    if (!grouped && plainLength > (unit === 1 ? 9 : 4)) continue;
    let value = (grouped ? Number(digits.replace(/[.,]/g, '')) : Number(digits.replace(',', '.'))) * unit;
    if (tail) {
      if (unit < MILLION) continue;
      value += Number(tail) / 10 ** tail.length * unit;
    }
    let start = m.index!, end = start + whole.length;
    const half = unit >= 1000 && text.slice(end).match(/^\s*(?:rưỡi|ruoi)(?![\p{L}\p{N}])/iu);
    if (half) { value += unit / 2; end += half[0].length; }
    // "3 triệu 500 nghìn" là một số tiền.
    const previous = found.at(-1);
    if (previous && unit === 1000 && /^\s+$/.test(text.slice(previous.end, start)) &&
        previous.value % MILLION === 0 && previous.value >= MILLION && value < MILLION) {
      previous.value += value; previous.end = end;
      continue;
    }
    found.push({ start, end, value: Math.round(value) });
  }
  return found;
}

// Nhãn viết hoàn toàn bằng chữ: máy chủ từ chối mọi bản gửi còn chữ số.
function bucket(value: number) {
  if (value < 100_000) return 'dưới trăm nghìn';
  if (value < MILLION) return 'trăm nghìn đến dưới một triệu';
  if (value < 5 * MILLION) return 'một đến dưới năm triệu';
  if (value < 20 * MILLION) return 'năm đến dưới hai mươi triệu';
  if (value < 100 * MILLION) return 'hai mươi đến dưới một trăm triệu';
  return 'từ một trăm triệu';
}
const letter = (i: number): string => (i < 26 ? '' : letter(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

const maskContacts = (text: string) => text
  .replace(/\S+@\S+|(?:https?:\/\/|www\.)\S+|\b[\w.-]+\.[a-z]{2,}(?:[/?#]\S*)?/giu, '[LIÊN HỆ]');

/**
 * Tạo hàm che dùng cho cả một đoạn hội thoại, để cùng một số tiền luôn mang cùng chữ cái.
 * AI nhận khoảng giá trị, so sánh với số tiền trước đó và việc có khớp lệnh chuyển không; không nhận con số.
 */
export function createMasker(transferAmount = 0) {
  const seen: number[] = [];
  const token = (value: number) => {
    let index = seen.indexOf(value);
    const facts: string[] = [];
    if (index < 0) {
      index = seen.push(value) - 1;
      facts.push(bucket(value));
      if (index > 0) facts.push(`${value > seen[index - 1] ? 'lớn hơn' : 'nhỏ hơn'} ${letter(index - 1)}`);
      if (transferAmount > 0) facts.push(value === transferAmount ? 'khớp lệnh chuyển' : 'khác lệnh chuyển');
    }
    return `[TIỀN ${letter(index)}${facts.length ? ': ' + facts.join('; ') : ''}]`;
  };
  return (text: string) => {
    const clean = maskContacts(text.normalize('NFC'));
    let out = '', last = 0;
    for (const amount of findAmounts(clean)) {
      out += clean.slice(last, amount.start) + token(amount.value);
      last = amount.end;
    }
    // Mọi chữ số còn lại (tài khoản, điện thoại, OTP, giấy tờ, số không có đơn vị) đều bị che.
    return (out + clean.slice(last)).replace(/\p{N}+/gu, '[SỐ]');
  };
}

/** Cắt theo giới hạn của máy chủ mà không để lại nhãn bị đứt đôi. */
export const clip = (text: string, max = 300) => text.slice(0, max).replace(/\[[^\]]*$/u, text.length > max ? '' : '$&');
