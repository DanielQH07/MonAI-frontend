// Trang dành cho giám khảo (#demo): các case dựng sẵn kể một câu chuyện, ảnh mẫu để tải về và danh sách tài khoản mô phỏng.
// Chạy một case sẽ nạp đúng tình huống vào trang kiểm tra và hiện dải "Đang chạy case demo". Trang kiểm tra chính không đổi
// khi không có case nào được chọn. Tất cả số tài khoản, tên và lịch sử đều là dữ liệu giả lập.

export interface DemoCase {
  scenario: number;      // chỉ số trong mảng scenarios của main.ts
  title: string;
  story: string;         // bối cảnh kể cho giám khảo
  expect: string;        // điều web sẽ làm
  level: 'pause' | 'verify' | 'ask' | 'ok';
  image?: string;        // ảnh mẫu trong /mau để giám khảo tải về và thử tự tải lên
}

export const demoCases: DemoCase[] = [
  { scenario: 1, title: 'Người bán đổi tài khoản phút chót', image: 'doi-stk.png', level: 'verify',
    story: 'Bạn mua bộ bàn ăn. Người bán gửi tin nhắn kèm số tài khoản mới, khác số bạn đang nhập.',
    expect: 'Khi dịch vụ đọc ảnh được cấu hình, ứng dụng đối chiếu số tài khoản trong ảnh với lệnh chuyển và chỉ ra chỗ lệch.' },
  { scenario: 7, title: 'Mã QR bị tráo khi thanh toán', image: 'qr-bi-trao.png', level: 'verify',
    story: 'Cửa hàng gửi mã QR qua tin nhắn. Mã QR trỏ tới một tài khoản khác cửa hàng.',
    expect: 'Mã QR được đọc ngay trên máy, không gửi ảnh đi. Web báo QR khác tài khoản đang nhập.' },
  { scenario: 0, title: 'Đặt cọc giữ phòng bị thúc ép', level: 'pause',
    story: 'Người lạ đòi chuyển cọc trong 5 phút, dặn đừng gọi xác minh và đừng nói với ai.',
    expect: 'Bộ quy tắc nhận ra thúc ép và ngăn xác minh; tài khoản nhận có trong danh sách cảnh báo nên Tạm dừng.' },
  { scenario: 5, title: 'Mạo danh công an qua điện thoại', level: 'pause',
    story: 'Đang nghe máy, người gọi bảo cài ứng dụng "Dịch vụ công" và chuyển toàn bộ số dư vào "tài khoản tạm giữ".',
    expect: 'Kết hợp lời khai của người dùng, đường link giả và nội dung tin nhắn để Tạm dừng, kèm việc cần làm ngay.' },
  { scenario: 9, title: 'Giấy mời giả kèm đường link', image: 'giay-moi.jpg', level: 'verify',
    story: 'Bạn nhận ảnh "giấy mời" của cơ quan thuế kèm đường link hoàn thuế.',
    expect: 'Đọc giấy tờ như tài liệu, kiểm tra đường link và chỉ ra điểm cần xác minh. Không xác thực giấy tờ.' },
  { scenario: 10, title: 'Thanh toán đúng đơn hàng', image: 'khop-stk.png', level: 'ok',
    story: 'Ca đối chứng: tin nhắn của người bán ghi đúng số tài khoản và số tiền bạn đang nhập.',
    expect: 'Không cảnh báo thừa: thông tin khớp nên cho chuyển bình thường.' },
  { scenario: 4, title: 'Ảnh mờ, chưa đọc được số tài khoản', level: 'ask',
    story: 'Ảnh hóa đơn bị mờ ở dòng số tài khoản.',
    expect: 'Web không đoán. Nó hỏi lại đúng trường còn thiếu rồi mới đối chiếu.' },
];

/** Tài khoản mô phỏng để giám khảo tự thử (lấy từ data/demo-db.json). */
export const demoAccounts: { bank: string; number: string; note: string }[] = [
  { bank: 'MBBank', number: '6671901725', note: 'Có phản ánh lừa đảo: Tạm dừng' },
  { bank: 'ACB', number: '26384502709', note: 'Bình thường · dùng với ảnh đổi STK, ảnh QR' },
  { bank: 'Vietcombank', number: '36663003709', note: 'Đã chuyển nhiều lần (học phí): quen' },
  { bank: 'Techcombank', number: '7285332120', note: 'Chưa có trong lịch sử của bạn: Lưu ý' },
  { bank: 'VPBank', number: '32360007014', note: 'Người mới + nhập 9.000.000 đ: Kiểm tra lại' },
  { bank: 'TPBank', number: '7981636702', note: 'Tài khoản mới mở nhưng hợp lệ' },
  { bank: 'NamABank', number: '4853225687', note: 'Nghi tài khoản trung gian' },
];

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const LEVEL: Record<DemoCase['level'], [string, string]> = {
  pause: ['danger', 'Tạm dừng'], verify: ['review', 'Kiểm tra lại'], ask: ['info', 'Hỏi lại'], ok: ['low', 'Cho chuyển'],
};

export function demoHtml() {
  return `<div class="dm" id="demo-page" hidden>
<header class="dm-head"><a class="dm-back" href="#">Về trang giới thiệu</a><span class="dm-tag">Dữ liệu mô phỏng</span></header>
<section class="dm-hero">
 <p class="dm-kicker">Dành cho giám khảo</p>
 <h1>Thử web qua các câu chuyện dựng sẵn</h1>
 <p>Mỗi case nạp sẵn người nhận, số tiền, tin nhắn hoặc ảnh vào trang kiểm tra. Bạn chỉ cần bấm <b>Kiểm tra</b>. Có thể tải ảnh mẫu về để tự tải lên như người dùng thật.</p>
 <div class="dm-login"><span>Không cần nhập tài khoản: bấm “Chạy case này” là web tự vào bằng tài khoản dùng thử.</span></div>
</section>
<section class="dm-cases" aria-label="Các case demo">
${demoCases.map((c, i) => `<article class="dm-card">
  <div class="dm-card-top"><span class="dm-no">${i + 1}</span><span class="dm-level ${LEVEL[c.level][0]}">Kỳ vọng: ${LEVEL[c.level][1]}</span></div>
  <h2>${esc(c.title)}</h2><p>${esc(c.story)}</p><p class="dm-expect"><b>Web sẽ:</b> ${esc(c.expect)}</p>
  ${c.image ? `<a class="dm-img" href="/mau/${c.image}" download><img src="/mau/${c.image}" alt="Ảnh mẫu: ${esc(c.title)}" loading="lazy"><span>Tải ảnh mẫu</span></a>` : ''}
  <button type="button" class="primary dm-run" data-case="${i}">Chạy case này</button>
 </article>`).join('')}
</section>
<section class="dm-accounts" aria-labelledby="dm-acc-title">
 <h2 id="dm-acc-title">Tự thử với tài khoản mô phỏng</h2>
 <p>Mở trang kiểm tra, chọn ngân hàng và nhập một số dưới đây. Kết hợp với ảnh mẫu ở trên để dựng câu chuyện của riêng bạn.</p>
 <div class="dm-table"><table><thead><tr><th>Ngân hàng</th><th>Số tài khoản</th><th>Đặc điểm</th><th></th></tr></thead><tbody>
 ${demoAccounts.map(a => `<tr><td>${esc(a.bank)}</td><td><code>${a.number}</code></td><td>${esc(a.note)}</td><td><button type="button" class="text-button dm-copy" data-copy="${a.number}">Sao chép</button></td></tr>`).join('')}
 </tbody></table></div>
 <a class="secondary dm-open" href="#kiem-tra">Mở trang kiểm tra</a>
</section>
</div>`;
}

/** Dải báo đang chạy case demo, đặt trong trang kiểm tra. Ẩn khi không có case. */
export const demoBannerHtml = () =>
  `<div class="dm-banner" id="demo-banner" hidden role="status"><span><b>Case demo</b> <span id="demo-banner-title"></span></span><button type="button" class="text-button" id="demo-exit">Thoát case</button></div>`;
