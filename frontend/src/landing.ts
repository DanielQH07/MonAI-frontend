// Trang giới thiệu (hiển thị đầu tiên). Ứng dụng kiểm tra nằm ở #kiem-tra.
import {site} from './site';
const i=(d:string)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// Thương hiệu trên trang giới thiệu: Pause AI (biểu tượng nút tạm dừng trong ô vuông bo góc).
const pauseMark='<i class="lp-brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/></svg></i>';
const brandName='<span class="lp-brand-name">Pause <b>AI</b></span>';
const slogan='“Dù tình huống nào, chớ vội nôn nao, vì đã có <b>Pause</b>”';
const ic={
 shield:i('<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/>'),
 user:i('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
 chat:i('<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9h8M8 12h5"/>'),
 qr:i('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 19h2"/>'),
 phone:i('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z"/>'),
 link:i('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
 history:i('<path d="M4 12a8 8 0 1 0 2.3-5.6L4 8.7"/><path d="M4 4v4.7h4.7M12 8v4l3 2"/>'),
 lock:i('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
 check:i('<path d="m5 12 4 4L19 6"/>'),
 alert:i('<path d="M12 4 2.5 20h19L12 4Z"/><path d="M12 10v4m0 3h.01"/>'),
};
const dots=(cls:string)=>`<svg class="lp-dots ${cls}" viewBox="0 0 60 60" aria-hidden="true">${Array.from({length:16},(_,k)=>`<rect x="${(k%4)*16+2}" y="${Math.floor(k/4)*16+2}" width="5" height="5" rx="1" transform="rotate(45 ${(k%4)*16+4.5} ${Math.floor(k/4)*16+4.5})"/>`).join('')}</svg>`;

// Hai màn hình lấy theo giao diện hiện tại của ứng dụng: bước "Chuyển tiền tới" và kết quả kiểm tra.
const phoneInput=`<div class="lp-phone lp-phone-a" aria-hidden="true"><div class="lp-notch"></div><div class="lp-screen">
 <div class="lp-s-top"><span>BƯỚC 2 / 2</span><i style="width:100%"></i></div>
 <p class="lp-s-title">Chuyển tiền tới</p>
 <div class="lp-s-rc"><div class="lp-s-rc-head"><span class="lp-s-av">KN</span><div><b>NGUYEN KIM NHUNG</b><span>ACB · 26384502709</span></div></div>
  <div class="lp-s-rc-status">${ic.check}<span>Chưa ghi nhận báo cáo lừa đảo</span></div></div>
 <p class="lp-s-amount">200.000<small> đ</small></p>
 <div class="lp-s-chips"><span>Mình chuyển nhé</span><span>Cảm ơn nha</span></div>
 <div class="lp-s-btn">Xem kết quả kiểm tra</div></div></div>`;
const phoneResult=`<div class="lp-phone lp-phone-b" aria-hidden="true"><div class="lp-notch"></div><div class="lp-screen">
 <p class="lp-s-head">Kết quả kiểm tra</p>
 <div class="lp-s-verdict"><small>MỨC 4 · CẢNH BÁO</small><b>Có dấu hiệu lừa đảo</b><span>Đừng chuyển tiền lúc này. Hãy gọi lại cho người nhận bằng số bạn đã biết.</span></div>
 <p class="lp-s-sum">Chuyển <b>200.000 đ</b> tới <b>NGUYEN KIM NHUNG</b></p>
 <ul class="lp-s-list"><li>Tên trên đoạn chat khác chủ tài khoản nhận</li><li>Người quen mượn tiền gấp, tránh gọi điện</li></ul>
 <div class="lp-s-actions"><span class="on">Kiểm tra lại</span><span>Báo cáo</span></div></div></div>`;

export function landingHtml(){return `
<div class="lp" id="landing">
<div class="lp-nav-wrap"><nav class="lp-nav" aria-label="Điều hướng trang giới thiệu">
 <a class="lp-logo lp-brand" href="#" aria-label="Pause AI">${pauseMark}${brandName}</a><p class="lp-slogan lp-slogan-nav">${slogan}</p>
 <div class="lp-links"><a href="#cach-hoat-dong">Cách hoạt động</a></div>
 <a class="lp-btn lp-btn-ghost lp-nav-guide" href="#huong-dan">Hướng dẫn sử dụng</a>
 <a class="lp-btn lp-btn-light lp-nav-cta" href="#kiem-tra">Vào ứng dụng</a>
</nav></div>

<section class="lp-hero">
 <div class="lp-hero-inner">
  <div class="lp-hero-copy">
   <p class="lp-kicker lp-rise">Kiểm tra trước khi chuyển khoản</p>
   <h1 class="lp-rise">Kiểm tra người nhận có an toàn không trước khi chuyển tiền</h1>
   <p class="lp-lead lp-rise">Nhập số tài khoản, thêm tin nhắn hoặc ảnh người nhận gửi. Ứng dụng đối chiếu và chỉ ra dấu hiệu lừa đảo, kèm bằng chứng cụ thể.</p>
   <div class="lp-actions lp-rise"><a class="lp-btn lp-btn-light" href="#demo">Demo cho giám khảo</a></div>
   <p class="lp-trust lp-rise">${ic.lock} Miễn phí · Không hỏi OTP hay mật khẩu ngân hàng</p>
  </div>
  <a class="lp-hero-art" href="#kiem-tra" aria-label="Mở ứng dụng kiểm tra">${phoneResult}${phoneInput}${dots('d1')}${dots('d2')}<span class="lp-shape s1"></span><span class="lp-shape s2"></span><span class="lp-shape s3"></span></a>
 </div>
</section>

<section class="lp-stats" aria-labelledby="lp-stats-title">
 <h2 id="lp-stats-title">Cảnh báo đúng lúc giúp người dùng dừng lại</h2>
 <div class="lp-stats-row">
  <div><b>5,6 triệu</b><span>lượt khách hàng nhận cảnh báo khi chuyển tiền qua hệ thống SIMO</span></div>
  <div><b>1,9 triệu</b><span>lượt đã tạm dừng hoặc hủy giao dịch sau cảnh báo</span></div>
  <div><b>6.300 tỷ đồng</b><span>tổng giá trị các giao dịch được dừng lại</span></div>
 </div>
 <p class="lp-source">Số liệu Ngân hàng Nhà nước tính đến 28/09/2026, theo <a href="https://cafef.vn/hon-19-trieu-luot-khach-hang-dung-giao-dich-sau-canh-bao-gian-lan-18826100811053583.chn" target="_blank" rel="noopener">CafeF</a>. Ứng dụng này là bản mô phỏng độc lập, không kết nối SIMO hay ngân hàng.</p>
</section>

<section class="lp-section" id="cach-hoat-dong" aria-labelledby="lp-how-title">
 <div class="lp-head"><p class="lp-kicker dark">Cách hoạt động</p><h2 id="lp-how-title">Ba bước, như khi bạn chuyển khoản</h2></div>
 <ol class="lp-steps">
  <li><span class="lp-step-no">1</span><h3>Nhập người nhận</h3><p>Chọn ngân hàng, nhập số tài khoản hoặc quét mã QR. Ứng dụng hiện tên chủ tài khoản và báo nếu tài khoản đã bị phản ánh.</p></li>
  <li><span class="lp-step-no">2</span><h3>Nhập số tiền</h3><p>So với thói quen chuyển tiền của chính bạn: người nhận quen hay mới, số tiền có khác thường không.</p></li>
  <li><span class="lp-step-no">3</span><h3>Thêm bằng chứng khi cần</h3><p>Tải ảnh chat, hóa đơn hoặc dán link. AI đọc nội dung, code đối chiếu số tài khoản và số tiền, rồi chỉ ra từng lý do kèm câu trích.</p></li>
 </ol>
</section>

<section class="lp-section lp-alt" id="kiem-tra-duoc-gi" aria-labelledby="lp-feat-title">
 <div class="lp-head"><h2 id="lp-feat-title">Đối chiếu nhiều nguồn trong một lần kiểm tra</h2></div>
 <div class="lp-features">
  <div>${ic.chat}<h3>Tin nhắn và hóa đơn</h3><p>Đổi tài khoản phút chót, đòi OTP, thúc ép, ngăn gọi xác minh. Số tài khoản và số tiền trên ảnh có khớp lệnh chuyển không.</p></div>
  <div>${ic.qr}<h3>Mã QR và đường link</h3><p>Đọc VietQR ngay trên máy, báo khi QR trỏ sang tài khoản khác. Phát hiện tên miền giả, link rút gọn, tệp .apk.</p></div>
  <div>${ic.user}<h3>Thói quen của bạn</h3><p>Người nhận lần đầu, số tiền lớn bất thường, nhiều người nhận mới trong vài phút.</p></div>
  <div>${ic.alert}<h3>Danh sách cảnh báo</h3><p>Tài khoản, số điện thoại, trang mạng xã hội đã bị phản ánh lừa đảo (dữ liệu mô phỏng).</p></div>
 </div>
</section>

<section class="lp-section" id="kieu-lua-dao" aria-labelledby="lp-scam-title">
 <div class="lp-head"><p class="lp-kicker dark">Kiểu lừa đảo</p><h2 id="lp-scam-title">Những kiểu lừa đảo chuyển khoản hay gặp</h2></div>
 <ul class="lp-scams">
  <li><b>Mạo danh người thân</b><span>Nick Zalo, Facebook của người quen bị chiếm, kẻ gian nhắn mượn tiền gấp và đưa số tài khoản của người khác.</span></li>
  <li><b>Việc nhẹ lương cao</b><span>Tuyển cộng tác viên, thực tập sinh làm online lương rất cao, rồi đòi phí giữ chỗ hoặc nạp tiền để “làm nhiệm vụ”.</span></li>
  <li><b>Trúng thưởng, nhận quà</b><span>Báo trúng xe máy, tiền mặt từ “Facebook” hay doanh nghiệp lớn, yêu cầu đóng phí hoặc nhập thông tin để nhận giải.</span></li>
  <li><b>Đổi số tài khoản phút chót</b><span>Người bán, đối tác hoặc chủ nhà bỗng báo đổi tài khoản nhận tiền, thường kèm lý do “tài khoản cũ đang bị lỗi”.</span></li>
  <li><b>Link giả mạo Facebook</b><span>Tin nhắn báo trang hoặc nick sắp bị khóa, vi phạm bản quyền, kèm link đăng nhập giả để lấy mật khẩu và chiếm tài khoản.</span></li>
 </ul>
</section>

<section class="lp-cta">
 <div class="lp-cta-inner"><h2>Còn phân vân? Kiểm tra trước, chuyển sau.</h2><p>Mất khoảng một phút. Không cần liên kết ngân hàng.</p><div class="lp-cta-actions"><a class="lp-btn lp-btn-light" href="#kiem-tra">Kiểm tra ngay</a><a class="lp-btn lp-btn-ghost" href="#demo">Case demo cho giám khảo</a></div></div>
 ${dots('d3')}
</section>

${footerHtml()}
</div>`;}

/**
 * Hiệu ứng trang giới thiệu: chữ hiện dần khi mở trang; điện thoại nghiêng theo con trỏ và lún xuống khi bấm
 * rồi mở ứng dụng. Tắt khi người dùng chọn giảm chuyển động.
 */
export function initLanding(){
 revealOnScroll();
 const art=document.querySelector<HTMLElement>('.lp-hero-art');if(!art)return;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 requestAnimationFrame(()=>document.querySelector('.lp-hero')?.classList.add('in'));
 if(calm)return;
 art.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=art.getBoundingClientRect();
  art.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*10+'deg');art.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*8+'deg');});
 art.addEventListener('pointerleave',()=>{art.style.setProperty('--rx','0deg');art.style.setProperty('--ry','0deg');});
 art.addEventListener('pointerdown',()=>art.classList.add('pressed'));
 for(const ev of ['pointerup','pointerleave','pointercancel'])art.addEventListener(ev,()=>art.classList.remove('pressed'));
 // Giữ hiệu ứng lún một nhịp rồi mới chuyển trang, để người dùng thấy phản hồi của cú nhấn.
 art.addEventListener('click',e=>{e.preventDefault();art.classList.add('pressed');setTimeout(()=>{art.classList.remove('pressed');location.hash='#kiem-tra';},180);});
}

/** Lướt xuống tới đâu, chữ ở đó mờ dần rồi rõ lên (các mục cùng nhóm hiện lần lượt). Không chạy khi người dùng bật giảm chuyển động. */
function revealOnScroll(){
 const root=document.getElementById('landing');
 if(!root||matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
 const items=root.querySelectorAll<HTMLElement>('.lp-stats h2,.lp-stats-row>*,.lp-head,.lp-steps>li,.lp-features>div,.lp-scams>li,.lp-cta-inner,.lp-foot-brand,.lp-foot nav');
 const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('lp-shown');io.unobserve(e.target);}},{threshold:.15,rootMargin:'0px 0px -40px 0px'});
 items.forEach(el=>{const i=el.parentElement?Array.prototype.indexOf.call(el.parentElement.children,el):0;el.style.setProperty('--lp-delay',Math.min(i,5)*90+'ms');el.classList.add('lp-reveal');io.observe(el);});
}
export function footerHtml(){return `<div class="lp-foot" role="contentinfo">
 <div class="lp-foot-inner">
  <div class="lp-foot-brand"><a class="lp-logo lp-brand dark" href="#" aria-label="Pause AI">${pauseMark}${brandName}</a><p class="lp-slogan">${slogan}</p><p>Công cụ kiểm tra người nhận, tin nhắn, mã QR và đường link trước khi bạn chuyển khoản. Bản thử nghiệm, dữ liệu tài khoản là giả lập.</p></div>
  <nav aria-label="Sản phẩm"><h2>Sản phẩm</h2><a href="#kiem-tra">Kiểm tra ngay</a><a href="#cach-hoat-dong">Cách hoạt động</a><a href="#kieu-lua-dao">Kiểu lừa đảo</a></nav>
  <nav aria-label="Hỗ trợ"><h2>Hỗ trợ</h2><a href="#trang/cau-hoi">Câu hỏi thường gặp</a><a href="#trang/da-bi-lua">Nếu đã bị lừa chuyển tiền</a></nav>
  <nav aria-label="Pháp lý"><h2>Pháp lý</h2><a href="#trang/dieu-khoan">Điều khoản sử dụng</a><a href="#trang/bao-mat">Bảo vệ dữ liệu cá nhân</a><a href="#trang/mien-tru">Miễn trừ và nguồn dữ liệu</a></nav>
 </div>
 <div class="lp-foot-bottom"><span>© ${site.year} ${site.name}${site.operator?' · '+site.operator:''}. Làm tại Việt Nam.</span><span>Kết quả kiểm tra không thay thế xác minh của ngân hàng hoặc cơ quan chức năng.</span></div>
</div>`;}
