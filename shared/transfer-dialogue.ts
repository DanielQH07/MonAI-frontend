import type { Result } from './engine';

export type DialogueTurn = { speaker: 'user' | 'other' | 'unknown'; text: string };

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');
const request = /\b(?:chuyen|nop|gui|tra|hoan|nhap)\b/;
const advice = /\b(?:dung|khong|chua|cam)\s+(?:chuyen|nop|gui|tra|hoan|nhap)\b|\b(?:chua can|khong can|khong duoc|khong nen)\s+(?:chuyen|nop|gui|tra|hoan|nhap)\b|\b(?:neu|vi du|ho bao|ho noi)\b/;

const urgentPatterns: { code: string; title: string; matches: (text: string) => boolean }[] = [
  {
    code: 'REFUND_BYPASS', title: 'Yêu cầu hoàn tiền và bỏ qua kiểm tra qua ngân hàng',
    matches: text => /\b(?:hoan|tra sang)\b/.test(text) && /\b(?:dung|khong can)\s+(?:doi|cho|kiem tra|goi)\b[^.!?]{0,50}\b(?:so du|ngan hang|tra soat|tien vao)\b/.test(text),
  },
  {
    code: 'REPAY_FOR_REFUND', title: 'Yêu cầu chuyển thêm để được hoàn khoản đã trả',
    matches: text => /\b(?:chuyen|nop|tra)\s+(?:lai|them|lan hai)\b[^.!?]{0,65}\b(?:de|moi)\s+(?:duoc |nhan |lay lai )*hoan\b/.test(text),
  },
  {
    code: 'CODE_IN_AMOUNT', title: 'Yêu cầu nhập mã vào ô số tiền',
    matches: text => /\bnhap\b[^.!?]{0,20}\bma\b[^.!?]{0,60}\b(?:o|truong)\s+so tien\b/.test(text),
  },
  {
    code: 'COERCED_PROOF_PAYMENT', title: 'Yêu cầu chuyển tiền để chứng minh và ngăn gọi xác minh',
    matches: text => /\bchuyen tien de chung minh\b/.test(text) && /\b(?:dung|khong duoc) goi\b/.test(text),
  },
  {
    code: 'OFF_RECORD_FEE', title: 'Yêu cầu chuyển tiền riêng để xử lý hồ sơ hoặc giấy tờ',
    matches: text => /\b(?:chuyen|nop|tra)\b[^.!?]{0,55}\btai khoan\b/.test(text) &&
      /\b(?:dan xep don|khoan xac minh.{0,25}nhan them)\b/.test(text) &&
      /\b(?:ca nhan|giay|ho so|don)\b/.test(text),
  },
];

export function reviewTransferDialogue(result: Result, turns: DialogueTurn[]): void {
  const opposing = turns.filter(turn => turn.speaker === 'other');
  for (const rule of urgentPatterns) {
    const evidence = opposing.find(turn => {
      const text = fold(turn.text).trim();
      return !text.endsWith('?') && request.test(text) && !advice.test(text) && rule.matches(text);
    });
    if (!evidence) continue;
    result.signals.push({code: rule.code, title: rule.title, detail: evidence.text, source: 'Lời đối phương · Quy tắc hội thoại'});
    result.intervention = 'pause';
    result.level = 'danger';
    result.weight = 99;
    break;
  }

  const own = turns.filter(turn => turn.speaker === 'user').map(turn => fold(turn.text)).join('\n');
  const other = opposing.map(turn => fold(turn.text)).join('\n');
  if (/\b(?:chua bao tien vao|chua thay tien vao|chua nhan duoc tien)\b/.test(own) &&
      /\b(?:hoan|chuyen nham)\b/.test(own + '\n' + other) &&
      !/\b(?:da thay|da nhan|da vao)\b[^.!?\n]{0,25}\b(?:tien|giao dich den)\b/.test(own)) {
    result.missing.push({field:'receipt_confirmation', question:'Bạn đã thấy tiền vào trong lịch sử giao dịch của mình chưa?', detail:'Mở ứng dụng ngân hàng bằng lối truy cập quen thuộc và kiểm tra giao dịch đến trước khi hoàn tiền.'});
  }
  const unclearPurpose = /\b(?:lenh (?:nhap|da luu)|khoan tien dang dien|viec chuyen khoan)\b[^.!?\n]{0,65}\b(?:chua ro|co lien quan gi|o dau ra)\b/.test(own) ||
    (/\bma dat (?:phong|cho)\b/.test(other) && /\b(?:gia phong hay ma gi|day so nay thuc su dung vao dau)\b/.test(own));
  if (unclearPurpose && result.intervention !== 'pause') {
    result.missing.push({field:'purpose', question:'Lệnh chuyển này dùng để thanh toán khoản nào?', detail:'Xác nhận mục đích và khoản phải trả qua kênh đã biết, rồi bổ sung bằng chứng để kiểm tra lại.'});
  }
}
