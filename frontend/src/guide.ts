// Trang "Hướng dẫn sử dụng" (#huong-dan): khung điện thoại, mỗi bước là một màn hình mô phỏng giao diện thật,
// có mũi tên chỉ vào chỗ cần thao tác kèm một dòng giải thích. Người xem bấm "Tiếp theo" cho tới hết,
// hoặc bấm "Đăng nhập" bất cứ lúc nào. Chỉ là hình minh họa: không gọi API, không đổi dữ liệu.
import './guide.css';

const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ic = {
  pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/></svg>',
  upload: svg('<path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>'),
  chev: svg('<path d="m7 10 5 5 5-5"/>'),
  alert: svg('<path d="M12 9v4m0 4h.01"/><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
};
/** Mũi tên cong chỉ lên chỗ cần bấm, kèm dòng giải thích. */
const tip = (text: string) => `<div class="gd-tip" role="note"><svg class="gd-arrow" viewBox="0 0 60 46" aria-hidden="true"><path d="M48 44C44 22 30 10 10 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M18 1 8 6l8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><p>${text}</p></div>`;
const head = (step: string, title: string) => `<div class="gd-m-head"><span class="gd-m-step">${step}</span><b>${title}</b></div>`;

type Step = { title: string; desc: string; screen: string };
const steps: Step[] = [
  {
    title: 'Đăng nhập', desc: 'Tạo tài khoản hoặc dùng tài khoản thử để vào ứng dụng.',
    screen: `${head('Đăng nhập', 'Chào mừng trở lại')}
      <div class="gd-m-field"><small>Email hoặc số điện thoại</small><span>demo@kiemtra.vn</span></div>
      <div class="gd-m-field"><small>Mật khẩu</small><span>••••••••</span></div>
      <span class="gd-m-btn">Đăng nhập</span>
      <span class="gd-m-text gd-target">Dùng tài khoản thử</span>
      ${tip('Bấm <b>“Dùng tài khoản thử”</b> để điền sẵn tài khoản demo, rồi bấm Đăng nhập.')}`,
  },
  {
    title: 'Nhập người nhận', desc: 'Chọn ngân hàng và số tài khoản bạn định chuyển tiền tới.',
    screen: `${head('Bước 1 · Người nhận', 'Bạn chuyển tiền cho ai?')}
      <div class="gd-m-field"><small>Ngân hàng nhận</small><span>MBBank · Ngân hàng TMCP Quân đội ${ic.chev}</span></div>
      <div class="gd-m-field gd-target"><small>Số tài khoản nhận</small><span class="gd-mono">6671901725</span></div>
      ${tip('Nhập <b>số tài khoản</b> người nhận. Ứng dụng tra tên chủ tài khoản giống app ngân hàng.')}
      <span class="gd-m-btn">Tiếp tục</span>`,
  },
  {
    title: 'Nhập số tiền', desc: 'Ứng dụng so số tiền với thói quen chuyển tiền của chính bạn.',
    screen: `${head('Bước 2 · Số tiền', 'Chuyển tiền tới')}
      <div class="gd-m-card"><span class="gd-m-avatar">NP</span><div><b>NGUYEN VAN PHUC</b><small>MBBank · 6671901725</small></div></div>
      <div class="gd-m-amount gd-target">5.000.000<sup>đ</sup></div>
      ${tip('Nhập <b>số tiền</b> muốn chuyển. Số tiền lớn bất thường so với thói quen sẽ được nhắc.')}`,
  },
  {
    title: 'Xem cảnh báo người nhận', desc: 'Nhãn trên thẻ người nhận cho biết tài khoản có bị phản ánh không.',
    screen: `${head('Bước 2 · Số tiền', 'Chuyển tiền tới')}
      <div class="gd-m-card"><span class="gd-m-avatar">NP</span><div><b>NGUYEN VAN PHUC</b><small>MBBank · 6671901725</small></div></div>
      <div class="gd-m-status gd-target">${ic.alert}<span>Tài khoản này đã bị phản ánh lừa đảo</span></div>
      ${tip('Bấm vào <b>nhãn cảnh báo</b> để xem lý do và các bước nên làm trước khi chuyển.')}
      <div class="gd-m-amount">5.000.000<sup>đ</sup></div>`,
  },
  {
    title: 'Gửi thêm bằng chứng', desc: 'Không bắt buộc, nhưng giúp kiểm tra kỹ hơn.',
    screen: `${head('Kiểm tra kỹ hơn', 'Gửi ảnh tin nhắn hoặc link')}
      <div class="gd-m-drop gd-target">${ic.upload}<b>Chọn ảnh để đọc nội dung</b><small>Tin nhắn, biên lai, bài viết hoặc mã QR</small></div>
      ${tip('<b>Tải ảnh</b> tin nhắn, biên lai hoặc bài viết. AI đọc nội dung, đối chiếu tài khoản, số tiền, soi ảnh bị sửa hay do AI tạo.')}
      <div class="gd-m-field"><small>Đường dẫn trong tin nhắn (nếu có)</small><span>${ic.link} https://…</span></div>`,
  },
  {
    title: 'Đọc kết quả', desc: 'Mỗi cảnh báo đều kèm lý do và bằng chứng cụ thể.',
    screen: `${head('Kết quả kiểm tra', 'Kết quả')}
      <div class="gd-m-verdict gd-target"><small>MỨC 4 · CẢNH BÁO</small><b>Có dấu hiệu lừa đảo</b><span>Đừng chuyển tiền lúc này. Hãy gọi lại người nhận bằng số bạn đã biết.</span></div>
      ${tip('Xem <b>mức cảnh báo</b> và từng lý do bên dưới. Nghi ngờ thì dừng lại, gọi xác minh trước khi chuyển.')}
      <ul class="gd-m-reasons"><li>Người nhắn đổi số tài khoản phút chót</li><li>Bị hối thúc, dặn giữ bí mật</li></ul>`,
  },
];

export function guideHtml() {
  return `<div class="gd" id="guide" hidden>
  <div class="gd-shell">
    <div class="gd-top">
      <a class="gd-brand" href="#" aria-label="Về trang giới thiệu Pause AI"><i class="gd-brand-mark">${ic.pause}</i><span>Pause <b>AI</b></span></a>
      <a class="gd-login-link" href="#dang-nhap">Đăng nhập</a>
    </div>
    <h1 class="gd-title">Hướng dẫn sử dụng</h1>
    <p class="gd-count" id="gd-count" aria-live="polite"></p>
    <div class="gd-phone" aria-label="Màn hình minh họa">
      <div class="gd-notch" aria-hidden="true"></div>
      ${steps.map((s, i) => `<section class="gd-screen" data-gd="${i}" ${i ? 'hidden' : ''} aria-label="Bước ${i + 1}: ${s.title}">${s.screen}</section>`).join('')}
    </div>
    <div class="gd-caption"><h2 id="gd-step-title"></h2><p id="gd-step-desc"></p></div>
    <div class="gd-dots" aria-hidden="true">${steps.map((_, i) => `<span data-dot="${i}"></span>`).join('')}</div>
    <div class="gd-nav">
      <button type="button" class="secondary" id="gd-back">Quay lại</button>
      <button type="button" class="primary" id="gd-next">Tiếp theo</button>
      <a class="primary gd-done" id="gd-done" href="#dang-nhap" hidden>Đăng nhập để bắt đầu</a>
    </div>
  </div>
</div>`;
}

let cur = 0;
function show(i: number) {
  cur = Math.max(0, Math.min(steps.length - 1, i));
  document.querySelectorAll<HTMLElement>('#guide .gd-screen').forEach(s => { s.hidden = Number(s.dataset.gd) !== cur; });
  document.querySelectorAll<HTMLElement>('#guide [data-dot]').forEach(d => d.classList.toggle('on', Number(d.dataset.dot) === cur));
  const el = (id: string) => document.getElementById(id)!;
  el('gd-count').textContent = `Bước ${cur + 1} / ${steps.length}`;
  el('gd-step-title').textContent = steps[cur].title;
  el('gd-step-desc').textContent = steps[cur].desc;
  (el('gd-back') as HTMLButtonElement).disabled = cur === 0;
  const last = cur === steps.length - 1;
  el('gd-next').hidden = last; el('gd-done').hidden = !last;
}
/** Mở lại từ bước đầu mỗi lần vào trang hướng dẫn. */
export function openGuide() { show(0); }
export function initGuide() {
  const g = document.getElementById('guide'); if (!g) return;
  document.getElementById('gd-next')!.onclick = () => show(cur + 1);
  document.getElementById('gd-back')!.onclick = () => show(cur - 1);
  g.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); else if (e.key === 'ArrowLeft') show(cur - 1); });
  show(0);
}
