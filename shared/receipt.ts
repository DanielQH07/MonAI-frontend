// Kiểm tra biên lai chuyển khoản: có khớp với người nhận bạn đã nhập không, và có điểm nào vô lý không.
// Chạy trên trình duyệt bằng quy tắc cố định. Không tra kho giao dịch, không gửi biên lai đi đâu thêm.
// Kiểm tra này KHÔNG xác nhận được tiền đã chuyển thật; chỉ ngân hàng (app của người nhận) mới biết.
import { banks } from './banks';

export interface ReceiptFields {
  code: string | null; amounts: number[]; accounts: string[]; maskedTails: string[]; names: string[]; banks: string[];
  date: { y: number; m: number; d: number } | null; time: { h: number; min: number } | null;
}
export interface ReceiptContext { bank: string; account: string; amount: number; holder?: string | null; now?: Date }
export type CheckStatus = 'ok' | 'warn' | 'info';
export interface ReceiptCheck { key: 'account' | 'bank' | 'name' | 'amount' | 'amounts' | 'date' | 'time' | 'essentials'; status: CheckStatus; text: string }
export interface ReceiptReport { verdict: 'warn' | 'ok'; checks: ReceiptCheck[] }

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const money = (n: number) => n.toLocaleString('vi-VN') + ' đ';
// Chữ in hoa thường gặp trên biên lai nhưng không phải tên người.
const STOP = new Set('CHUYEN TIEN THANH CONG GIAO DICH NGAN HANG TAI KHOAN SO NOI DUNG PHI MA THOI GIAN NGUOI NHAN GUI TMCP BANK VND DONG THE HOA DON BIEN LAI MIEN QUAN DOI NGOAI THUONG VIET NAM KY A CHAU CK FT STK THONG TIN TRANG THAI THANH TOAN SUCCESS TRANSFER QR NAPAS'.split(' '));
const bankKeys = () => banks.map(b => ({ code: b.code, keys: [b.code, b.name].map(x => fold(x).toLowerCase().replace(/[^a-z0-9]/g, '')).filter(k => k.length >= 3) }));

/** Lấy các trường trên biên lai từ chữ AI đã đọc. Trường nào không thấy thì để trống, không đoán. */
export function parseReceipt(text: string): ReceiptFields {
  const t = String(text ?? '');
  const code = t.match(/(?:m[ãa]\s*(?:giao\s*d[ịi]ch|GD)|s[ốo]\s*tham\s*chi[ếe]u|reference|trace)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{5,})/i)?.[1] ?? t.match(/\bFT\d{8,}\b/)?.[0] ?? null;
  const amounts = [...new Set([...t.matchAll(/(\d{1,3}(?:[.,]\d{3})+|\d{4,12})\s*(?:VND|VNĐ|đ|đồng|d\b)/gi)].map(m => Number(m[1].replace(/[.,]/g, ''))).filter(n => n >= 1000))];
  const maskedTails = [...new Set([...t.matchAll(/[*xX•]{2,}\s?(\d{3,6})\b/g)].map(m => m[1]))];
  const clean = t.replace(/[*xX•]{2,}\s?\d{3,6}\b/g, ' ').replace(code ? new RegExp(code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : /$^/, ' ')
    .replace(/\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/g, ' ').replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ');
  const accounts = [...new Set([...clean.matchAll(/(?<![\d.,])\d(?:[ ]?\d){5,18}(?![\d.,]|\s*(?:VND|VNĐ|đ|đồng))/gi)].map(m => m[0].replace(/\D/g, '')).filter(d => d.length >= 6 && d.length <= 19 && !amounts.includes(Number(d))))];
  const names = [...new Set(fold(t).split(/\n|:|\||,|;/).flatMap(line => {
    const all = line.trim().split(/\s+/), words = all.filter(w => /^[A-Z]{1,8}$/.test(w));
    // Bỏ dòng chỉ gồm chữ của biên lai ("CHUYEN TIEN THANH CONG"); giữ tên người dù có chữ trùng (THANH, CONG, NAM…).
    return words.length >= 2 && words.length <= 6 && words.length === all.length && !words.every(w => STOP.has(w)) ? [words.join(' ')] : [];
  }))];
  const flat = fold(t).toLowerCase(), spaced = ' ' + flat.replace(/[^a-z0-9]+/g, ' ') + ' ';
  const foundBanks = bankKeys().filter(b => b.keys.some(k => k.length >= 5 ? flat.replace(/[^a-z0-9]/g, '').includes(k) : spaced.includes(' ' + k + ' '))).map(b => b.code);
  const d = t.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/), hm = t.match(/\b(\d{1,2}):(\d{2})(?::\d{2})?\b/);
  return { code, amounts, accounts, maskedTails, names, banks: [...new Set(foundBanks)],
    date: d ? { d: Number(d[1]), m: Number(d[2]), y: Number(d[3]) } : null, time: hm ? { h: Number(hm[1]), min: Number(hm[2]) } : null };
}

const nameWords = (s: string) => fold(s).toUpperCase().split(/[^A-Z]+/).filter(Boolean);
const sameName = (a: string, b: string) => { const x = nameWords(a), y = nameWords(b); return x.length > 0 && x.length === y.length && x.every((w, i) => w === y[i]); };

export function checkReceipt(f: ReceiptFields, c: ReceiptContext): ReceiptReport {
  const out: ReceiptCheck[] = []; const add = (key: ReceiptCheck['key'], status: CheckStatus, text: string) => out.push({ key, status, text });
  const acc = c.account.replace(/\D/g, '');

  // ---- Khớp với người nhận đã nhập ở bước 1 ----
  if (!acc) add('account', 'info', 'Chưa nhập số tài khoản người nhận ở bước 1 nên chưa so được.');
  else if (f.accounts.includes(acc)) add('account', 'ok', 'Số tài khoản trên biên lai trùng số bạn đã nhập.');
  else if (f.accounts.length) add('account', 'warn', `Số tài khoản trên biên lai (${f.accounts[0]}) khác số bạn đã nhập (${acc}).`);
  else if (f.maskedTails.length) add('account', f.maskedTails.some(s => acc.endsWith(s)) ? 'ok' : 'warn', f.maskedTails.some(s => acc.endsWith(s)) ? 'Số tài khoản trên biên lai bị che bớt, phần đuôi trùng số bạn đã nhập.' : `Đuôi số tài khoản trên biên lai (…${f.maskedTails[0]}) khác số bạn đã nhập.`);
  else add('account', 'info', 'Không thấy số tài khoản người nhận trên biên lai.');

  if (c.bank && c.bank !== 'Ngân hàng khác' && f.banks.length) {
    if (f.banks.includes(c.bank)) add('bank', 'ok', `Ngân hàng trên biên lai là ${c.bank}, đúng ngân hàng bạn đã chọn.`);
    else add('bank', 'warn', `Biên lai ghi ngân hàng ${f.banks[0]}, khác ngân hàng bạn đã chọn (${c.bank}).`);
  }

  if (f.names.length && c.holder) {
    if (f.names.some(n => sameName(n, c.holder!))) add('name', 'ok', 'Tên người nhận trên biên lai trùng tên chủ tài khoản.');
    else add('name', 'warn', `Tên trên biên lai (${f.names[0]}) khác tên chủ tài khoản (${c.holder}).`);
  } else if (f.names.length) add('name', 'info', `Tên đọc được trên biên lai: ${f.names[0]}. Chưa có tên chủ tài khoản để so (kiểm tra tên ở bước 1).`);

  if (c.amount > 0 && f.amounts.length) {
    if (f.amounts.includes(c.amount)) add('amount', 'ok', 'Số tiền trên biên lai trùng số tiền bạn đã nhập.');
    else add('amount', 'warn', `Số tiền trên biên lai (${money(f.amounts[0])}) khác số tiền bạn đã nhập (${money(c.amount)}).`);
  }

  // ---- Điểm vô lý bên trong biên lai ----
  const big = f.amounts.filter(n => n >= 10000);
  if (big.length > 1) add('amounts', 'warn', `Biên lai có nhiều số tiền khác nhau (${big.slice(0, 3).map(money).join(', ')}). Biên lai thật ghi một số tiền thống nhất ở phần đầu và dòng "Số tiền".`);
  if (f.date) {
    const { y, m, d } = f.date, dt = new Date(Date.UTC(y, m - 1, d));
    if (m < 1 || m > 12 || d < 1 || dt.getUTCMonth() !== m - 1) add('date', 'warn', `Ngày trên biên lai (${d}/${m}/${y}) không tồn tại.`);
    else {
      const now = c.now ?? new Date(), vn = new Date(now.getTime() + 7 * 3600000);
      const today = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate());
      if (dt.getTime() > today) add('date', 'warn', `Ngày trên biên lai (${d}/${m}/${y}) nằm ở tương lai.`);
      else if (f.time && dt.getTime() === today && f.time.h * 60 + f.time.min > vn.getUTCHours() * 60 + vn.getUTCMinutes() + 5) add('time', 'warn', 'Giờ trên biên lai muộn hơn bây giờ.');
    }
  }
  if (f.time && (f.time.h > 23 || f.time.min > 59)) add('time', 'warn', `Giờ trên biên lai (${f.time.h}:${String(f.time.min).padStart(2, '0')}) không tồn tại.`);
  if (!f.code && !f.date && !f.time) add('essentials', 'warn', 'Biên lai không có mã giao dịch và thời gian. Biên lai thật của ngân hàng luôn có hai mục này.');
  else if (!f.code) add('essentials', 'info', 'Không thấy mã giao dịch trên biên lai.');

  return { verdict: out.some(x => x.status === 'warn') ? 'warn' : 'ok', checks: out };
}
