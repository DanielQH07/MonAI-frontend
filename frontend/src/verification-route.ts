import type { Intervention } from '../../shared/pause';
import type { MissingFact } from '../../shared/evidence';

export type VerificationRoute = 'clarify' | 'conversation' | 'signals';

/**
 * Chọn nhánh xử lý. "Đã xác nhận hội thoại" KHÔNG có nghĩa là "đã đủ dữ kiện":
 * dù người dùng xác nhận bản chép, nếu số tài khoản hoặc số tiền trong bằng chứng bị cắt, lóa thì vẫn phải hỏi lại.
 */
export function verificationRoute(input: {
  confirmedConversation: boolean;
  hasQr: boolean;
  confidence: number;
  text: string;
  missing?: MissingFact[];
}): VerificationRoute {
  if (input.missing?.length) return 'clarify';
  if (input.confirmedConversation) return 'conversation';
  if (!input.hasQr && (input.confidence < 55 || /\?{3,}/.test(input.text))) return 'clarify';
  return 'signals';
}

/**
 * Tách "có cần tạm dừng ngay không?" khỏi "có cần hỏi thêm không?". Hai điều có thể cùng đúng:
 * ví dụ đối phương đòi OTP và ảnh phiếu lại bị mờ. Khi đó cảnh báo dừng được hiện trước, câu hỏi bổ sung đi kèm,
 * để việc hỏi lại không che mất cảnh báo quan trọng nhất.
 */
export type Outcome = { show: 'pause' | 'clarify' | 'result'; ask: boolean };
export function decideOutcome(route: VerificationRoute, intervention: Intervention): Outcome {
  const ask = route === 'clarify';
  if (intervention === 'pause') return { show: 'pause', ask };
  return { show: ask ? 'clarify' : 'result', ask };
}

/** Nhánh nào được phép chạy phần AI. Hội thoại đã xác nhận luôn được AI đọc, kể cả khi còn thiếu dữ kiện. */
export const aiAllowed = (route: VerificationRoute, confirmedConversation: boolean) => route !== 'clarify' || confirmedConversation;
