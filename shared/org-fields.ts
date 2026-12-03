// Lấy tên đơn vị phát hành, mã số thuế và hotline từ chữ đọc được trên hóa đơn doanh nghiệp (điện, nước, nhà mạng…).
// Chỉ những trường đã lọc theo mẫu cố định này được gửi đi tra web; nguyên văn chữ trong ảnh KHÔNG được đưa cho model,
// để ảnh không thể chứa câu lệnh điều khiển model (prompt injection).
export interface OrgFields { name: string | null; taxCode: string | null; hotlines: string[] }

const ORG = /(T[ỔO]NG\s+)?C[ÔO]NG\s+TY|CHI\s+NH[ÁA]NH|[ĐD]I[ỆE]N\s+L[ỰU]C|C[ẤA]P\s+N[ƯU][ỚO]C|VIETTEL|VNPT|MOBIFONE|VINAPHONE|FPT\s+TELECOM|EVN|NG[ÂA]N\s+H[ÀA]NG|B[ỆE]NH\s+VI[ỆE]N|TR[ƯU][ỜO]NG|C[ỤU]C\s+THU[ẾE]/i;

/** Chỉ giữ chữ cái (kể cả tiếng Việt), số và vài dấu thường gặp trong tên đơn vị. */
export const cleanOrgName = (s: string) => s.replace(/[^\p{L}\p{N} .,&()\-/]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

export function extractOrgFields(text: string): OrgFields {
  const lines = String(text ?? '').split(/\n/).map(l => l.replace(/^(Đối phương|Bạn):\s*/, '').trim()).filter(Boolean);
  const nameLine = lines.find(l => ORG.test(l) && l.length <= 160 && !/^(m[ãa] s[ốo] thu[ếe]|mst|hotline|t[ổo]ng [đd][àa]i|[đd]i[ệe]n tho[ạa]i)/i.test(l));
  const name = nameLine ? cleanOrgName(nameLine.replace(/^(đơn vị( bán hàng| phát hành| cung cấp)?|tên đơn vị|người bán|bên bán)\s*[:：]\s*/i, '')) || null : null;
  const tax = String(text ?? '').match(/(?:m[ãa]\s*s[ốo]\s*thu[ếe]|MST|tax\s*code)\s*[:：]?\s*(\d{10}(?:-\d{3})?|\d{13})/i)?.[1] ?? null;
  const taxCode = tax && /^\d{13}$/.test(tax) ? `${tax.slice(0, 10)}-${tax.slice(10)}` : tax;
  // Tổng đài 1800/1900 và số cố định, di động đi kèm chữ hotline/tổng đài/CSKH/điện thoại.
  const hot = [...String(text ?? '').matchAll(/(?:hotline|t[ổo]ng\s*[đd][àa]i|cskh|[đd]i[ệe]n\s*tho[ạa]i|[đd]t|tel)\s*[:：]?\s*((?:\+84|0|1[89]00)[\d .]{5,13}\d)/gi)].map(m => m[1].replace(/[ .]/g, ''))
    .concat([...String(text ?? '').matchAll(/\b(1[89]00[ .]?\d{2,4}[ .]?\d{0,4})\b/g)].map(m => m[1].replace(/[ .]/g, '')));
  const hotlines = [...new Set(hot.filter(h => /^(?:\+84|0)\d{9,10}$|^1[89]00\d{4,6}$/.test(h)))].slice(0, 3);
  return { name, taxCode, hotlines };
}

/** Có đủ dấu hiệu là hóa đơn của doanh nghiệp, tổ chức (không phải biên lai chuyển khoản giữa cá nhân). */
export const isBusinessDoc = (f: OrgFields) => !!(f.taxCode || (f.name && f.hotlines.length));
