// So tên hiển thị trên mạng xã hội (có thể viết tắt, biệt danh: "PMai", "Mai Phạm", "Bé Na") với tên chủ tài khoản ngân hàng.
// Chạy bằng quy tắc cố định để cùng đầu vào luôn cho cùng kết quả; không dùng mô hình cho bước này.
export type NameMatch = { verdict: 'match' | 'partial' | 'mismatch' | 'unknown'; message: string };

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
// Từ xưng hô hoặc từ đệm hay gặp trong tên hiển thị, không phải một phần của họ tên.
const FILLER = new Set(['anh', 'chi', 'em', 'be', 'co', 'chu', 'bac', 'ong', 'ba', 'di', 'cau', 'mo', 'shop', 'store', 'official', 'nho', 'xinh', 'iu', 'yeu']);

/** Tách tên hiển thị thành các phần: "PMai" → ["p","mai"], "Nguyễn T. Hoa" → ["nguyen","t","hoa"]. */
export function nameTokens(display: string): string[] {
  const spaced = fold(display).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
  // Cụm 2 chữ in hoa đứng riêng ("PM", "NT") là chữ viết tắt, tách thành từng chữ cái.
  return spaced.split(/[^A-Za-z]+/).filter(Boolean).flatMap(t => /^[A-Z]{2}$/.test(t) ? [...t] : [t])
    .map(t => t.toLowerCase()).filter(t => !FILLER.has(t));
}

export function compareNames(display: string, holder: string): NameMatch {
  const shown = display.trim();
  const tokens = nameTokens(shown);
  const holderWords = fold(holder).toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (!tokens.length || !holderWords.length) return { verdict: 'unknown', message: `Không so được tên “${shown}” với chủ tài khoản.` };
  const words = tokens.filter(t => t.length > 1);
  const initials = tokens.filter(t => t.length === 1);
  const matchedWords = words.filter(w => holderWords.includes(w));
  const otherWords = words.filter(w => !holderWords.includes(w));
  const initialsOk = initials.every(i => holderWords.some(h => h[0] === i));
  if (!words.length)
    return initialsOk
      ? { verdict: 'unknown', message: `Tên “${shown}” chỉ là chữ viết tắt nên chưa đủ để so với chủ tài khoản ${holder}.` }
      : { verdict: 'mismatch', message: `Tên “${shown}” không khớp chữ cái nào với chủ tài khoản ${holder}.` };
  if (!matchedWords.length)
    return { verdict: 'mismatch', message: `Tên trên tin nhắn “${shown}” khác tên chủ tài khoản ${holder}. Hãy gọi điện hỏi lại người quen trước khi chuyển.` };
  if (!otherWords.length && initialsOk)
    return { verdict: 'match', message: `Tên trên tin nhắn “${shown}” có vẻ khớp chủ tài khoản ${holder}. Tên khớp vẫn chưa chắc là đúng người, vì nick có thể đã bị chiếm.` };
  return { verdict: 'partial', message: `Tên trên tin nhắn “${shown}” chỉ khớp một phần với chủ tài khoản ${holder}. Hãy hỏi lại người quen qua cuộc gọi.` };
}
