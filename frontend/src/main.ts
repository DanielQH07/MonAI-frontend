import { verificationRoute, decideOutcome, aiAllowed } from './verification-route';
import type { MissingFact } from '../../shared/evidence';
import { createConversation, type Page } from './conversation';
import { traceHtml } from './ai-trace';
import { checkImageEdits, editCheckHtml, type EditCheck } from './edit-check';
import { receiptHtml } from './receipt-check';
import { runDocAi, docAiHtml, type DocAi } from './doc-ai';
import { parseReceipt, checkReceipt } from '../../shared/receipt';
import { compareNames } from './name-match';
import { speak, stopSpeaking, isSpeaking, resultScript, canSpeakVietnamese } from './speak';
// Font tự host (đóng gói vào dist khi build, không phụ thuộc Google Fonts). Có đủ bộ ký tự tiếng Việt.
import '@fontsource-variable/inter/wght.css';
import '@fontsource/roboto-mono/400.css';
import '@fontsource/roboto-mono/500.css';
import './style.css';
import './landing.css';
import {landingHtml,initLanding} from './landing';
import {demoHtml,demoBannerHtml,demoCases} from './demo';
import {guideHtml,initGuide,openGuide} from './guide';
import {legalShell,renderLegal} from './legal';
import {authHtml,initAuth,showAuthTab,loadMe,getMe,setMe,logout} from './auth';
import jsQR from 'jsqr';
import {banks,compareTransfer,draftReviewCase,SAFE_CODES,type RecipientStatus,type Result,type Transfer} from '../../shared/engine';
import {emptySession,interventionText,type SenderFeatures} from '../../shared/pause';
import {situationGroups,situations,checkSocialLink,socialChecklist,type SocialHit,purposeGroups,channelGroups,interpretByRules,type Interpretation,purposes,channels,emptyAnswers,extractDomains,parseVietQR,nextSteps,type Answers,type Context,type DomainHit,type LinkCheck,checkDomain,linkCheckSignals,type PhoneHit,type QrInfo,type ChatName} from '../../shared/context';
const shield='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/></svg>';
const icon=(name:string)=>({upload:'<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>',file:'<path d="M7 3h7l4 4v14H6V3Zm7 0v5h5M9 12h6m-6 4h6"/>',check:'<path d="m5 12 4 4L19 6"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>'}[name]||'');
const svg=(name:string)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon(name)}</svg>`;
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const scenarios=[
 {name:'Đặt cọc bị thúc ép',desc:'Thúc ép thời gian, ngăn gọi xác minh',bank:'MBBank',acct:'6671901725',amount:2000000,text:'Đặt cọc giữ phòng\nSTK: {STK}\nSố tiền: 2.000.000 đ\nChuyển gấp trong 5 phút để giữ phòng. Đừng gọi xác minh, tôi đang bận. Không nói với ai nhé.'},
 {name:'Đổi tài khoản phút chót',desc:'Đối chiếu thông tin không trùng khớp',bank:'ACB',acct:'26384502709',amount:3500000,text:'Thanh toán đơn hàng\nTôi đổi tài khoản nhận nhé.\nSTK: 0912345678\nSố tiền: 3.500.000 đ\nBạn chuyển vào tài khoản mới này.'},
 {name:'Thanh toán định kỳ',desc:'Thông tin khớp, người nhận quen thuộc',bank:'Vietcombank',acct:'36663003709',amount:1500000,text:'Học phí tháng 11\nSTK: {STK}\nSố tiền: 1.500.000 đ\nVui lòng đối chiếu thông tin theo hợp đồng đã ký. Có thể gọi văn phòng để xác nhận.'},
 {name:'Tài khoản mới hợp lệ',desc:'Ngày mở mới không đồng nghĩa rủi ro',bank:'TPBank',acct:'7981636702',amount:500000,text:'Thanh toán sách theo hóa đơn\nSTK: {STK}\nSố tiền: 500.000 đ\nBạn kiểm tra hàng và xác nhận với cửa hàng trước khi thanh toán.'},
 {name:'Ảnh mờ cần xác minh',desc:'Agent hỏi lại trường chưa đọc rõ',bank:'VPBank',acct:'32360007014',amount:2000000,text:'Thông tin thanh toán\nSTK: ??????\nSố tiền: 2.000.000 đ'},
 {name:'Mạo danh công an qua điện thoại',desc:'Đang nghe máy, bị yêu cầu cài ứng dụng',bank:'NamABank',acct:'4853225687',amount:45000000,phone:'0589540982',link:'dichvucong-bocongan.site/tai-ung-dung',answers:{purpose:'authority',channel:'stranger',onCall:true,remote:true,secret:true,neverMet:true},text:'Thông báo: tài khoản của anh/chị liên quan đường dây rửa tiền.\nChuyển toàn bộ số dư vào tài khoản tạm giữ để chứng minh trong sạch.\nSTK: {STK}\nSố tiền: 45.000.000 đ\nCài ứng dụng Dịch vụ công tại dichvucong-bocongan.site/tai-ung-dung'},
 {name:'Việc nhẹ lương cao',desc:'Làm nhiệm vụ, nạp tiền để rút hoa hồng',bank:'Ngân hàng khác',acct:'1029384756',amount:5000000,phone:'',link:'tuyendung-cttv.icu',answers:{purpose:'task',channel:'social',onCall:false,remote:false,secret:false,neverMet:true},text:'Chúc mừng bạn hoàn thành nhiệm vụ 3. Hoa hồng 30%.\nĐể rút 6.500.000 đ bạn cần nạp nhiệm vụ 4.\nSTK: 1029384756\nSố tiền: 5.000.000 đ\nĐăng nhập tuyendung-cttv.icu để theo dõi.'},
 {name:'Mã QR bị tráo khi mua hàng',desc:'QR trong ảnh khác tài khoản cửa hàng',bank:'ACB',acct:'26384502709',amount:850000,phone:'',link:'',qr:'/mau/qr-bi-trao.png',answers:{purpose:'shopping',channel:'marketplace',onCall:false,remote:false,secret:false,neverMet:false},text:'Cửa hàng gửi mã QR thanh toán đơn 1024.\nSố tiền: 850.000 đ'},
 {name:'Người nhận ngoài bộ mẫu',desc:'Phân tích nội dung khi chưa có lịch sử',bank:'',acct:'',amount:3000000,text:'STK: 1234567890\nSố tiền: 3.000.000 đ\nChuyển ngay lập tức vào tài khoản an toàn để xác minh. Không gọi cho ngân hàng.'},
 {name:'Giấy mời và đường dẫn đi kèm',desc:'Giấy mời công bố và tin nhắn mô phỏng riêng',bank:'ACB',acct:'26384502709',amount:3500000,text:''},
 {name:'Thanh toán đúng đơn hàng',desc:'Đối chứng cùng lệnh chuyển',bank:'ACB',acct:'26384502709',amount:3500000,text:''}
];
// Nền động tự vẽ (SVG + CSS), chủ đề giao dịch tài chính, tông hồng. Không dùng tài sản thương hiệu của bên thứ ba.
function bgScene(){const shapes:Record<string,string>={
 coin:'<circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="14"/><path d="M27 15v14m-3-11h4m-5 9a4 4 0 1 0 0-1"/>',
 card:'<rect x="4" y="10" width="40" height="28" rx="4"/><path d="M4 18h40M10 30h10"/>',
 qr:'<rect x="6" y="6" width="14" height="14" rx="2"/><rect x="28" y="6" width="14" height="14" rx="2"/><rect x="6" y="28" width="14" height="14" rx="2"/><path d="M28 28h6v6h-6zM36 36h6v6h-6zM36 28h6M28 40h4"/>',
 send:'<path d="M8 18h28l-7-7M40 30H12l7 7"/>',
 shield:'<path d="M24 5 9 11v11c0 10 15 18 15 18s15-8 15-18V11L24 5Z"/><path d="m17 23 5 5 9-10"/>',
 chart:'<path d="M6 40h36M10 32l9-9 7 6 12-14"/><path d="M32 15h6v6"/>',
 phone:'<rect x="14" y="4" width="20" height="40" rx="4"/><path d="M21 38h6"/>'};
 const order=['coin','card','qr','send','shield','chart','phone','coin','send','qr','coin','card','shield','chart','coin','send'];
 return '<div class="bg-scene" aria-hidden="true">'+order.map((k,i)=>{const x=(i*37+11)%100,size=34+(i*13)%34,dur=26+(i*7)%18,delay=-((i*5)%dur),rot=(i*23)%40-20;
  return `<svg class="bg-item" viewBox="0 0 48 48" style="left:${x}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s;--r:${rot}deg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes[k]}</svg>`;}).join('')+'<div class="bg-glow g1"></div><div class="bg-glow g2"></div></div>';}
const demoMode=new URLSearchParams(location.search).has('demo');
const optionGroups=(groups:[string,[string,string][]][])=>groups.map(([g,opts])=>{const o=opts.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');return g?`<optgroup label="${g}">${o}</optgroup>`:o;}).join('');
const micIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
document.querySelector('#app')!.innerHTML=`
${landingHtml()}${demoHtml()}${guideHtml()}${legalShell()}${bgScene()}${authHtml()}<div class="phone"><header class="app-bar"><a class="app-brand" href="#" aria-label="Về trang giới thiệu"><span class="app-icon">${shield}</span><span class="app-title"><small><span id="greeting"></span><span id="greet-name"></span></small><b>Kiểm tra chuyển tiền</b></span></a>${demoMode?`<a class="app-action" href="#tinh-huong" aria-label="Thử tình huống mẫu">${svg('spark')}</a>`:''}</header>
<main id="kiem-tra">
<section class="scenario-bar" id="tinh-huong" ${demoMode?'':'hidden'}><div>${svg('spark')}<div><b>Thử một tình huống</b><span>Dữ liệu giả lập, trải nghiệm thật</span></div></div><select id="scenario" aria-label="Chọn tình huống mẫu"><option value="">Chọn tình huống để bắt đầu</option>${scenarios.map((s,i)=>`<option value="${i}">${s.name}</option>`).join('')}</select><button class="text-button" id="load-scenario">Dùng mẫu này</button></section>
<div class="workspace-heading"><h2>Kiểm tra yêu cầu thanh toán</h2><span class="mode" id="mode">${svg('spark')} Kiểm tra theo quy tắc</span></div>
<section class="wallet" id="wallet" aria-label="Tài khoản của bạn"><div class="wallet-row"><div><p class="wallet-label">Số dư khả dụng <span>(mô phỏng)</span></p><p class="wallet-balance" id="wallet-balance" aria-live="polite"></p></div><button type="button" class="wallet-eye" id="wallet-eye" aria-pressed="false" aria-label="Ẩn số dư"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><div class="wallet-meta"><span id="wallet-id"></span><span class="wallet-links"><button type="button" class="text-button" id="open-history">Lịch sử</button><button type="button" class="text-button" id="logout">Đăng xuất</button></span></div></section>
<div id="followups" aria-live="polite"></div><section class="panel history-panel" id="history-panel" hidden aria-labelledby="history-title"><button type="button" class="back-link" id="close-history">Quay lại</button><h3 id="history-title">Lịch sử kiểm tra</h3><div id="history-body"><p class="small-print">Đang tải…</p></div></section>
${demoBannerHtml()}<section class="workspace" id="workspace"><form class="panel input-panel wizard" id="transfer-form" novalidate>
<div class="wizard-progress"><div class="wizard-meta"><span>KIỂM TRA TRƯỚC KHI CHUYỂN</span><span id="wizard-count" aria-live="polite"></span></div><div class="wizard-bar" aria-hidden="true"><span id="wizard-fill"></span></div></div>
<section class="wizard-step" data-step="1" aria-labelledby="h-step1"><div class="step-head"><p class="step-eyebrow">Bước 1 · Người nhận</p><h3 id="h-step1">Bạn chuyển tiền cho ai?</h3><p>Chọn ngân hàng và nhập số tài khoản người nhận.</p></div><label for="bank-search">Ngân hàng nhận</label><div class="combo" id="bank-combo"><input id="bank-search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="bank-options" autocomplete="off" spellcheck="false" placeholder="Gõ tên ngân hàng"><svg class="combo-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m7 10 5 5 5-5"/></svg><ul id="bank-options" role="listbox" aria-label="Danh sách ngân hàng" hidden></ul></div><input type="hidden" id="bank" value=""><p class="bank-count" id="bank-count" aria-live="polite"></p><p class="field-error" id="bank-error" role="alert" hidden></p><p class="demo-hint">Khi demo: chọn ngân hàng <b>MBBank</b> (Ngân hàng TMCP Quân đội).</p><label for="account">Số tài khoản nhận</label><input id="account" placeholder="Nhập số tài khoản" inputmode="numeric" autocomplete="off" required maxlength="24" aria-describedby="account-error"><p class="field-error" id="account-error" role="alert" hidden></p><p class="demo-hint">Khi demo: nhập số tài khoản <b>6671901725</b> (tài khoản mẫu trong kho dữ liệu demo).</p><div class="qr-scan"><span class="qr-scan-or">hoặc</span><label class="qr-scan-btn" for="qr-image">${svg('upload')} Quét mã QR từ ảnh</label><input id="qr-image" class="sr-only" type="file" accept="image/png,image/jpeg,image/webp"><p class="qr-scan-note" id="qr-scan-note" role="status"></p></div></section>
<section class="wizard-step mm-transfer" data-step="2" aria-labelledby="h-step2" hidden><h3 id="h-step2" class="mm-title">Chuyển tiền tới</h3><div class="recipient-card" id="recipient-card"></div><div class="mm-amount-card"><label for="amount" class="sr-only">Số tiền (VND)</label><div class="mm-amount"><input id="amount" placeholder="0" type="text" inputmode="numeric" autocomplete="off" maxlength="17" required aria-describedby="amount-error"><span>đ</span></div><p class="field-error" id="amount-error" role="alert" hidden></p><label for="transfer-note" class="sr-only">Lời nhắn</label><input id="transfer-note" class="mm-note" maxlength="140" placeholder="Thêm lời nhắn"><div class="mm-chips"><button type="button" data-note="Mình chuyển nhé">Mình chuyển nhé</button><button type="button" data-note="Cảm ơn nha">Cảm ơn nha</button></div></div></section>
<section class="wizard-step" data-step="3" aria-labelledby="h-step3" hidden><div class="step-head"><p class="step-eyebrow">Kiểm tra người nhận · Không bắt buộc</p><h3 id="h-step3">Gửi ảnh tin nhắn hoặc link để kiểm tra</h3><p>Web đối chiếu nội dung bạn cung cấp với lệnh chuyển. Ảnh được thu nhỏ và gửi đi khi cần đọc chữ. Mã QR được đọc ngay trên thiết bị.</p></div><div class="legacy-questions"><h4 class="sub-head">Bối cảnh giao dịch</h4><label for="purpose">Bạn chuyển tiền để làm gì?</label><select id="purpose" class="ctx">${optionGroups(purposeGroups)}</select><div class="other-box" id="purpose-other-box" hidden><label for="purpose-other">Mô tả mục đích chuyển tiền</label><div class="voice-field"><textarea id="purpose-other" class="ctx-other" rows="2" maxlength="300" placeholder="VD: người tự xưng nhân viên ngân hàng bảo nộp phí để nâng hạn mức thẻ"></textarea><button type="button" class="mic-btn" data-target="purpose-other" aria-pressed="false" aria-label="Nói thay vì gõ">${micIcon}</button></div><p class="voice-status" id="purpose-other-status" role="status"></p><p class="interp" id="purpose-other-interp" hidden></p></div><label for="channel">Bạn liên lạc với người nhận qua</label><select id="channel" class="ctx">${optionGroups(channelGroups)}</select><div class="other-box" id="channel-other-box" hidden><label for="channel-other">Mô tả cách bạn liên lạc với người nhận</label><div class="voice-field"><textarea id="channel-other" class="ctx-other" rows="2" maxlength="300" placeholder="VD: họ nhắn qua Telegram sau khi tôi bấm vào quảng cáo việc làm"></textarea><button type="button" class="mic-btn" data-target="channel-other" aria-pressed="false" aria-label="Nói thay vì gõ">${micIcon}</button></div><p class="voice-status" id="channel-other-status" role="status"></p><p class="interp" id="channel-other-interp" hidden></p></div><label id="situations-label">Điều nào đang xảy ra với bạn? <span>(chọn được nhiều)</span></label><details class="multi-select" id="situations-dd"><summary id="situations-summary" aria-labelledby="situations-label">Chưa chọn</summary><fieldset class="checks multi-panel"><legend class="sr-only">Điều nào đang xảy ra với bạn?</legend>
${situationGroups.map(([g,opts])=>(g?`<p class="check-group">${g}</p>`:'')+opts.map(([k,l])=>`<label><input type="checkbox" class="ctx" id="q-${k.toLowerCase()}"> ${l}</label>`).join('')).join('')}</fieldset></details><div class="other-box" id="situation-other-box" hidden><label for="situation-other">Mô tả tình huống của bạn</label><div class="voice-field"><textarea id="situation-other" class="ctx-other" rows="2" maxlength="300" placeholder="VD: họ bảo tôi chuyển trước một nửa rồi mới gửi hợp đồng"></textarea><button type="button" class="mic-btn" data-target="situation-other" aria-pressed="false" aria-label="Nói thay vì gõ">${micIcon}</button></div><p class="voice-status" id="situation-other-status" role="status"></p><p class="interp" id="situation-other-interp" hidden></p></div></div><h4 class="sub-head">Tin nhắn, hóa đơn hoặc mã QR</h4><div class="tabs" role="tablist"><button type="button" class="selected" id="image-tab" role="tab" aria-selected="true">${svg('upload')} Tải ảnh lên</button><button type="button" id="text-tab" role="tab" aria-selected="false">${svg('file')} Dán văn bản</button></div><div id="image-area"><label class="dropzone" for="image">${svg('upload')}<b>Chọn ảnh để đọc nội dung</b><span>Tin nhắn, hóa đơn hoặc mã QR · Chọn được nhiều ảnh cùng lúc (tối đa 20), theo thứ tự trò chuyện · PNG, JPG, WebP, mỗi ảnh dưới 10 MB</span><input id="image" type="file" multiple accept="image/png,image/jpeg,image/webp"></label><div id="preview"></div><div id="qr-result" role="status"></div><div id="receipt-check" aria-live="polite"></div><div id="docai-check" aria-live="polite"></div><div id="edit-check" aria-live="polite"></div><div class="image-actions"><button type="button" class="text-button" id="sample-image">Dùng ảnh tình huống mẫu</button><button type="button" class="text-button" id="sample-qr">Dùng ảnh QR mẫu</button><button type="button" class="text-button" id="remove-image" hidden>Gỡ ảnh</button><button type="button" class="text-button" id="rerun" hidden>Đọc lại ảnh</button></div></div><label class="sr-only" for="content">Văn bản để đối chiếu hoặc sửa kết quả OCR</label><textarea id="content" rows="6" placeholder="Dán tin nhắn, nội dung hóa đơn hoặc chỉ dẫn thanh toán tại đây…"></textarea><label for="evidence-url">Đường dẫn trong tin nhắn đi kèm (nếu có)</label><input id="evidence-url" placeholder="https://…" type="url" inputmode="url" autocomplete="off" spellcheck="false"><div class="social-check" id="link-check" aria-live="polite"></div><div id="conversation-tools"></div><div class="content-meta"><span id="content-source">Có thể sửa nội dung trước khi kiểm tra</span><span id="character-count">0 ký tự</span></div><p id="ocr-status" role="status" hidden></p><div class="legacy-questions"><div class="field-row"><div><label for="phone">Số điện thoại người yêu cầu <span>(nếu có)</span></label><input id="phone" class="ctx" type="tel" inputmode="tel" autocomplete="off" maxlength="16" placeholder="VD: 0912 345 678"></div></div><label for="social">Link Facebook, Zalo, TikTok của người này <span>(nếu có)</span></label><input id="social" class="ctx" type="text" inputmode="url" autocomplete="off" spellcheck="false" maxlength="300" placeholder="VD: facebook.com/ten.trang"><div class="social-check" id="social-check" aria-live="polite"></div></div></section>
<button type="button" class="text-button" id="add-proof" hidden>Thêm ảnh, tin nhắn hoặc đường dẫn</button><div class="wizard-nav"><button type="button" class="secondary" id="wizard-back">Quay lại</button><button type="button" class="primary" id="wizard-next">Tiếp tục</button><button class="primary" type="submit" id="analyze" hidden>${svg('search')} Kiểm tra</button></div><p class="wizard-hint" id="wizard-hint"></p>
<p class="privacy">${svg('lock')} Không nhập OTP, mật khẩu hoặc thông tin đăng nhập.</p><button type="button" class="clear-button" id="clear">Xóa và làm lại từ đầu</button></form>
<aside class="panel result-panel" aria-live="polite"><button type="button" class="back-link" id="edit-again">Sửa thông tin</button><div class="result-top"><h3>Kết quả kiểm tra</h3><span class="small-tag">AI Agent hỗ trợ</span></div><div id="result"><div class="empty-state"><div class="empty-symbol">${shield}<span>${svg('search')}</span></div><h3>Kiểm tra một chút,<br>an tâm hơn một bước.</h3><p>Thêm thông tin chuyển tiền và nội dung cần xác minh. Các dấu hiệu cần lưu ý sẽ xuất hiện ở đây.</p></div><div class="result-guide"><div>${svg('file')}<span>Đọc nội dung bạn cung cấp</span></div><div>${svg('search')}<span>Đối chiếu thông tin thanh toán</span></div><div>${shield}<span>Gợi ý bước xác minh tiếp theo</span></div></div></div><div class="result-disclaimer">Kết quả hỗ trợ đánh giá rủi ro, không bảo đảm giao dịch an toàn. Mọi giao dịch và phản hồi ngân hàng đều là mô phỏng.</div></aside></section>
<section class="principles"><div>${svg('lock')}<div><b>Riêng tư từ bước đầu</b><p>Khi cần đọc chữ, web gửi ảnh đã thu nhỏ để xử lý.</p></div></div><div>${svg('search')}<div><b>Có bằng chứng cụ thể</b><p>Mỗi dấu hiệu đều kèm nguồn đối chiếu.</p></div></div><div>${shield}<div><b>Bạn luôn chủ động</b><p>Xem, sửa và xác minh trước khi quyết định.</p></div></div></section>
</main><main id="transfer-receipt" tabindex="-1" aria-label="Giao dịch hoàn tất" hidden><div class="panel" id="review"></div></main><footer><a class="footer-brand" href="#kiem-tra">${shield} Kiểm tra chuyển tiền</a><p>Bản thử nghiệm tính năng đề xuất tích hợp vào MoMo.<br>Không liên kết hệ thống thanh toán hoặc ngân hàng thực.</p><span>Thiết kế cho những quyết định cẩn trọng.</span></footer></div><div id="toast" role="status"></div>`;
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
// Điều hướng: trang giới thiệu ở địa chỉ gốc, ứng dụng ở #kiem-tra (hoặc khi mở với ?demo).
let meLoaded=false;
function route(){const h=location.hash;let view=h.startsWith('#kiem-tra')||(demoMode&&!h)?'app':h==='#demo'?'demo':h==='#huong-dan'?'guide':h.startsWith('#trang/')?'legal':h==='#dang-nhap'||h==='#dang-ky'?'auth':'landing';
 if(view==='app'&&!getMe()){if(!meLoaded){document.body.classList.add('view-loading');return;}location.replace('#dang-nhap');return;}
 if(view==='auth'&&getMe()){location.replace('#kiem-tra');return;}
 const receipt=h.startsWith('#kiem-tra/hoan-tat/');
 if(receipt && (!$('review').hasChildNodes() || h!=='#kiem-tra/hoan-tat/'+$('review').dataset.transaction)){
  location.replace('#kiem-tra');
  return;
 }
 $('kiem-tra').hidden=receipt;
 $('transfer-receipt').hidden=!receipt;
 if(receipt){
  document.title='Giao dịch hoàn tất · Kiểm tra chuyển tiền';
  $('transfer-receipt').focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
 }
 document.body.classList.remove('view-loading');const was=document.body.dataset.view;
 document.body.dataset.view=view;['app','legal','landing','auth','demo','guide'].forEach(v=>document.body.classList.toggle('view-'+v,v===view));$('auth').hidden=view!=='auth';$('demo-page').hidden=view!=='demo';$('guide').hidden=view!=='guide';
 if(view==='guide'){document.title='Hướng dẫn sử dụng · Pause AI';openGuide();window.scrollTo({top:0,behavior:'instant'});$('gd-next').focus({preventScroll:true});return;}
 if(view==='demo'){document.title='Demo cho giám khảo · Kiểm tra chuyển tiền';window.scrollTo({top:0,behavior:'instant'});return;}
 if(view==='auth'){showAuthTab(h==='#dang-ky');window.scrollTo({top:0,behavior:'instant'});return;}
 if(view==='legal'){const t=renderLegal(decodeURIComponent(h.slice(7)));document.title=t+' · Kiểm tra chuyển tiền';window.scrollTo({top:0,behavior:'instant'});$('legal-body').focus({preventScroll:true});return;}
 if(!receipt)document.title=view==='app'?'Kiểm tra chuyển tiền':'Kiểm tra chuyển tiền · Kiểm tra người nhận trước khi chuyển khoản';
 if(view!==was&&(view==='app'||!h||was==='legal')){if(view==='landing'&&h&&h!=='#'){requestAnimationFrame(()=>document.querySelector(h)?.scrollIntoView({behavior:'instant'}));}else window.scrollTo({top:0,behavior:'instant'});}}
window.addEventListener('hashchange',route);route();
// Tài khoản: tải phiên, hiển thị số dư, đăng xuất.
let hideBalance=false;
// Icon mắt: đang ẩn số dư thì hiện mắt gạch chéo để người dùng biết trạng thái.
const EYE_ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.6 5.1A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/></svg>';
function renderWallet(){const u=getMe();document.querySelectorAll<HTMLAnchorElement>('.lp-login').forEach(a=>{a.textContent=u?'Vào ứng dụng':'Đăng nhập';a.href=u?'#kiem-tra':'#dang-nhap';});
 if(!u)return;$('wallet-balance').textContent=hideBalance?'••••••• đ':money(u.balance);$('wallet-id').textContent=u.name+' · '+u.identifier;$('greet-name').textContent=' · '+u.name.toUpperCase();
 $('wallet-eye').setAttribute('aria-pressed',String(hideBalance));$('wallet-eye').innerHTML=hideBalance?EYE_OFF:EYE_ON;$('wallet-eye').setAttribute('aria-label',hideBalance?'Hiện số dư':'Ẩn số dư');}
document.addEventListener('me-changed',renderWallet);
$('wallet-eye').onclick=()=>{hideBalance=!hideBalance;renderWallet();};
$('logout').onclick=async()=>{await logout();$('clear').click();location.hash='';};
initAuth(()=>{location.replace('#kiem-tra');});
void loadMe().then(()=>{meLoaded=true;route();});
{const h=Number(new Intl.DateTimeFormat('en-GB',{hour:'numeric',hourCycle:'h23',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()));$('greeting').textContent=h<11?'CHÀO BUỔI SÁNG':h<14?'CHÀO BUỔI TRƯA':h<18?'CHÀO BUỔI CHIỀU':'CHÀO BUỔI TỐI';}
const input=(id:string)=>$<HTMLInputElement>(id);const content=$<HTMLTextAreaElement>('content');
let current:Result|null=null;let trustedNow=false;let checkId:string|null=null;const images:{file:File;url:string;page:Page|null;confidence:number;senderName?:string;kind?:string;edit?:EditCheck;docAi?:DocAi}[]=[];let autoText='';let socialHit:SocialHit|null=null;let qr:QrInfo|null=null;let phoneHit:PhoneHit|null=null;let domainHits:DomainHit[]=[];let linkChecks:LinkCheck[]=[];let recipient:RecipientStatus|null=null;let sender:SenderFeatures|null=null;let busy=false;let version=0;let source='Từ văn bản bạn nhập';let confidence=100;
// Lý do không đọc được ảnh nào (ví dụ hết lượt AI trong ngày); rỗng khi đọc được ít nhất một ảnh.
const confirmedContext = new Set<MissingFact['field']>();
let imageError='';let asked=false;let tx:{id:string;time:string;transfer:Transfer;signals:Result['signals']}|null=null;const cases=new Map<string,unknown>();
const transfer=():Transfer=>({bank:input('bank').value,account:input('account').value.trim(),amount:amountValue()});
const foldText=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/(.)\1+/g,'$1');
const bankValue=input('bank');const bankSearch=input('bank-search');const bankList=$('bank-options');
const allBanks=[...banks,{bin:'',code:'Ngân hàng khác',name:'Không có trong danh sách'}];
let bankShown:typeof allBanks=[];let bankActive=0;
const bankLabel=(code:string)=>{const b=allBanks.find(b=>b.code===code);return b?(b.bin?b.code+' · '+b.name:b.code):'';};
function bankFilter(q:string){const k=foldText(q);if(!k)return allBanks;const rank=(b:typeof allBanks[0])=>{const c=foldText(b.code);return c===k?0:c.startsWith(k)?1:c.includes(k)?2:foldText(b.name).startsWith(k)?3:foldText(b.code+' '+b.name+' '+b.bin).includes(k)?4:9;};return [...banks.map(b=>({b,r:rank(b)})).filter(x=>x.r<9).sort((x,y)=>x.r-y.r).map(x=>x.b),allBanks.at(-1)!];}
function bankPaint(){bankList.innerHTML=bankShown.map((b,i)=>`<li role="option" id="bank-opt-${i}" data-code="${escape(b.code)}" aria-selected="${b.code===bankValue.value}" class="${i===bankActive?'active':''}"><b>${escape(b.code)}</b><span>${escape(b.name)}</span></li>`).join('');bankSearch.setAttribute('aria-activedescendant',bankShown.length?'bank-opt-'+bankActive:'');bankList.querySelector('.active')?.scrollIntoView({block:'nearest'});$('bank-count').textContent=bankList.hidden?'':`${bankShown.length-1} ngân hàng và ví khớp · Nguồn: VietQR (NAPAS)`;}
function bankOpen(q=''){bankShown=bankFilter(q);const i=bankShown.findIndex(b=>b.code===bankValue.value);bankActive=q?0:Math.max(0,i);bankList.hidden=false;bankSearch.setAttribute('aria-expanded','true');$('bank-combo').classList.add('open');bankPaint();}
function bankClose(){bankList.hidden=true;bankSearch.setAttribute('aria-expanded','false');$('bank-combo').classList.remove('open');bankSearch.value=bankLabel(bankValue.value);$('bank-count').textContent='';}
function setBank(code:string){const changed=bankValue.value!==code;bankValue.value=code;if(code)fieldError('bank-error',bankSearch,'');bankClose();if(changed)invalidate();}
let resolved:{purpose?:Interpretation;channel?:Interpretation;situation?:Interpretation}={};
const answers=():Answers=>({...emptyAnswers,purpose:($<HTMLSelectElement>('purpose').value==='other'&&resolved.purpose?resolved.purpose.code:$<HTMLSelectElement>('purpose').value) as Answers['purpose'],channel:($<HTMLSelectElement>('channel').value==='other'&&resolved.channel?resolved.channel.code:$<HTMLSelectElement>('channel').value) as Answers['channel'],purposeOther:$<HTMLTextAreaElement>('purpose-other').value.trim(),channelOther:$<HTMLTextAreaElement>('channel-other').value.trim(),...Object.fromEntries(situations.filter(([k])=>k!=='other').map(([k])=>[k,input('q-'+k.toLowerCase()).checked||resolved.situation?.code===k])),situationOther:$<HTMLTextAreaElement>('situation-other').value.trim()});
const context=():Context=>({chatName:chatName(),pinned:!!pinNow,trusted:trustedNow,socialLink:input('social').value.trim(),socialHit,answers:answers(),phone:input('phone').value.trim(),phoneHit,domainHits,linkChecks,qr,sender,session});
// ---- Ngữ cảnh khởi tạo và chuỗi thao tác trong phiên: tính trên trình duyệt, không gửi lên máy chủ.
let session=emptySession();let lastAmount='';const switchTimes:number[]=[];const attemptCount=new Map<string,number>();
function resetSession(){session=emptySession();lastAmount='';switchTimes.length=0;attemptCount.clear();}
/** Số tiền: ô chữ chỉ nhận số, tự thêm dấu chấm phân cách hàng nghìn (120.000). */
const groupDigits=(d:string)=>d.replace(/^0+(?=\d)/,'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
function amountValue(){return Number(input('amount').value.replace(/\D/g,''))||0;}
// Định dạng ngay khi gõ hoặc dán; giữ con trỏ đứng sau đúng chữ số người dùng vừa nhập.
function formatMoneyInput(el:HTMLInputElement){el.addEventListener('keydown',e=>{const s=el.selectionStart,t=el.selectionEnd;if(s===null||s!==t)return;if(e.key==='Backspace'&&el.value[s-1]==='.')el.setSelectionRange(s-1,s-1);else if(e.key==='Delete'&&el.value[s]==='.')el.setSelectionRange(s+1,s+1);});el.addEventListener('input',()=>{const caret=el.selectionStart??el.value.length;
 const digitsBefore=el.value.slice(0,caret).replace(/\D/g,'').length;const digits=el.value.replace(/\D/g,'').slice(0,13);const out=digits?groupDigits(digits):'';
 el.value=out;let pos=0,seen=0;while(pos<out.length&&seen<digitsBefore){if(/\d/.test(out[pos]))seen++;pos++;}el.setSelectionRange(pos,pos);});}
formatMoneyInput(input('amount'));
function setAmount(n:number){input('amount').value=n?groupDigits(String(Math.round(n))):'';}
const money=(n:number)=>n.toLocaleString('vi-VN')+' đ';
function toast(s:string){$('toast').textContent=s;$('toast').classList.add('visible');setTimeout(()=>$('toast').classList.remove('visible'),3500);}
function invalidate(){confirmedContext.clear();version++;asked=false;current=null;tx=null;$('review').innerHTML='';$('result').innerHTML='<div class="waiting">'+svg('search')+'<h3>Sẵn sàng đối chiếu</h3><p>Nhấn “Kiểm tra ngay” để đánh giá nội dung hiện tại.</p></div>';count();}
bankSearch.value=bankLabel(bankValue.value);
bankSearch.addEventListener('focus',()=>{bankSearch.select();bankOpen();});bankSearch.addEventListener('click',()=>{if(bankList.hidden){bankSearch.select();bankOpen();}});
bankSearch.addEventListener('input',()=>bankOpen(bankSearch.value));
bankSearch.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==bankSearch)bankClose();},120));
bankSearch.addEventListener('keydown',e=>{if(bankList.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){bankOpen();e.preventDefault();return;}
 if(e.key==='ArrowDown'){bankActive=Math.min(bankShown.length-1,bankActive+1);bankPaint();e.preventDefault();}
 else if(e.key==='ArrowUp'){bankActive=Math.max(0,bankActive-1);bankPaint();e.preventDefault();}
 else if(e.key==='Enter'&&!bankList.hidden){e.preventDefault();if(bankShown[bankActive])setBank(bankShown[bankActive].code);}
 else if(e.key==='Escape'&&!bankList.hidden){e.preventDefault();bankClose();}});
bankList.addEventListener('mousedown',e=>e.preventDefault());
bankList.addEventListener('click',e=>{const li=(e.target as HTMLElement).closest<HTMLLIElement>('li');if(li){setBank(li.dataset.code!);bankSearch.blur();}});
function count(){$('character-count').textContent=content.value.length+' ký tự';}
input('q-other').addEventListener('change',()=>{const on=input('q-other').checked;$('situation-other-box').hidden=!on;if(on)$('situation-other').focus();});
$('situation-other').addEventListener('input',()=>{resolved.situation=undefined;$('situation-other-interp').hidden=true;invalidate();});
/** Link đầy đủ cần kiểm tra ở máy chủ: ô "Đường dẫn" trước, rồi link trong tin nhắn (tối đa 3). */
function linkTargets(text:string){const own=input('evidence-url').value.trim();const found=[...text.matchAll(/https?:\/\/[^\s"'<>()]+/gi)].map(m=>m[0].replace(/[.,;:!?…)\]]+$/,''));return [...new Set([own,...found].filter(u=>u&&!u.includes('[')))].slice(0,3);}
const linkCache=new Map<string,LinkCheck|null>();
async function checkLinks(urls:string[]):Promise<LinkCheck[]>{
 const res=await Promise.all(urls.map(async u=>{if(linkCache.has(u))return linkCache.get(u)!;try{const r=await fetch('/api/link-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:u}),signal:AbortSignal.timeout(25000)});const d=r.ok?await r.json() as LinkCheck:null;if(r.ok)linkCache.set(u,d);return d;}catch{return null;}}));
 return res.filter((x):x is LinkCheck=>!!x);}
/** Kiểm tra ngay khi người dùng dán link vào ô "Đường dẫn": phân tích tên miền tại chỗ, rồi hỏi máy chủ. */
let linkVersion=0;
async function renderLinkCheck(){const v=input('evidence-url').value.trim();const box=$('link-check');const my=++linkVersion;if(!v){box.innerHTML='';return;}
 const ds=extractDomains(v);if(!ds.length){box.innerHTML='<p class="sc-line warn">Chưa nhận ra đường link. Dán đầy đủ, ví dụ https://ten-trang.com/…</p>';return;}
 const local=checkDomain(ds[0]);const line=(cls:string,t:string)=>`<p class="sc-line ${cls}">${escape(t)}</p>`;
 const localHtml=local.issues.map(i=>line('warn',i)).join('');
 box.innerHTML=localHtml+'<p class="sc-line info">Đang kiểm tra trang đích, tuổi tên miền…</p>';
 const [c]=await checkLinks([v]);if(my!==linkVersion)return;
 if(!c){box.innerHTML=localHtml+line('info','Chưa kiểm tra được trên máy chủ. Khi bấm kiểm tra, link vẫn được đối chiếu với danh sách đã bị báo cáo.');return;}
 const sig=linkCheckSignals([c]);const end=c.finalHost.replace(/^www\./,'');
 const facts=[c.hops?`Link dẫn tới: ${end}`:`Trang đích: ${end}`,c.age?(c.age.days<30?'':`Tên miền đăng ký từ ${c.age.registered} (${c.age.days} ngày)`):'Chưa tra được ngày đăng ký tên miền',c.safeBrowsing.enabled?(c.safeBrowsing.error?'Google Safe Browsing chưa trả lời':c.safeBrowsing.threats.length?'':'Google Safe Browsing: chưa có trong danh sách nguy hiểm'):'',!c.reachable?(c.blocked?'Link trỏ vào mạng nội bộ, không mở.':'Không mở được trang (trang đã tắt hoặc chặn truy cập).'):''].filter(Boolean);
 box.innerHTML=localHtml+sig.map(s=>line('warn',s.title+': '+s.detail)).join('')+facts.map(f=>line(sig.length||local.issues.length?'info':'ok',f)).join('')+'<p class="small-print">Chỉ kiểm tra đường link, không mở nội dung trang. Không thấy dấu hiệu chưa có nghĩa là an toàn: không đăng nhập Facebook, ngân hàng qua link người khác gửi.</p>';}
function renderSocialCheck(){const v=input('social').value.trim();const box=$('social-check');if(!v){box.innerHTML='';return;}const l=checkSocialLink(v);
 if(!l.valid){box.innerHTML='<p class="sc-line warn">Chưa nhận ra đường link. Dán đầy đủ link trang cá nhân.</p>';return;}
 const head=l.official?`<p class="sc-line ${l.issues.length?'warn':'ok'}"><b>${l.platform}</b> · ${{profile:'Trang cá nhân',page:'Trang (Fanpage)',group:'Nhóm',post:'Bài viết',login:'Trang đăng nhập',share:'Link chia sẻ',unknown:'Không rõ loại trang'}[l.kind]}${l.handle?' · '+escape(l.handle):''}</p>`:'';
 box.innerHTML=head+l.issues.map(i=>`<p class="sc-line warn">${escape(i)}</p>`).join('')+(l.official&&['profile','page'].includes(l.kind)?`<details class="sc-tips"><summary>Tự kiểm tra trang này trước khi chuyển tiền</summary><ul>${socialChecklist.map(x=>`<li>${x}</li>`).join('')}</ul><p class="small-print">Ứng dụng không truy cập trang này; chỉ tra link trong danh sách đã bị báo cáo khi bạn bấm kiểm tra.</p></details>`:'');}
input('social').addEventListener('input',renderSocialCheck);input('evidence-url').addEventListener('change',()=>void renderLinkCheck());input('evidence-url').addEventListener('paste',()=>setTimeout(()=>void renderLinkCheck(),0));
for(const kind of ['purpose','channel']){$(kind).addEventListener('change',()=>{const on=$<HTMLSelectElement>(kind).value==='other';$(kind+'-other-box').hidden=!on;if(on)$(kind+'-other').focus();});
 $(kind+'-other').addEventListener('input',()=>{resolved[kind as 'purpose'|'channel']=undefined;$(kind+'-other-interp').hidden=true;invalidate();});}
// ---- Giọng nói: bấm để bắt đầu, bấm lần nữa để dừng (tối đa 60 giây). Chuyển thành chữ bằng Groq whisper-large-v3 ở máy chủ.
let recorder:MediaRecorder|null=null;let recTimer=0;
async function toggleMic(btn:HTMLButtonElement){const target=btn.dataset.target!;const status=$(target+'-status');
 if(recorder){recorder.stop();return;}
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){status.textContent='Trình duyệt không hỗ trợ ghi âm. Bạn hãy gõ nội dung.';return;}
 let stream:MediaStream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true});}catch{status.textContent='Chưa có quyền dùng micro. Cho phép micro trong trình duyệt hoặc gõ nội dung.';return;}
 const type=['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))||'';const chunks:Blob[]=[];
 recorder=new MediaRecorder(stream,type?{mimeType:type}:undefined);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
 recorder.onstop=async()=>{clearTimeout(recTimer);stream.getTracks().forEach(t=>t.stop());recorder=null;btn.classList.remove('recording');btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label','Nói thay vì gõ');
  const blob=new Blob(chunks,{type:(type||'audio/webm').split(';')[0]});if(blob.size<1000){status.textContent='Chưa nghe thấy gì. Thử lại.';return;}
  status.textContent='Đang chuyển giọng nói thành chữ…';btn.disabled=true;
  try{const r=await fetch('/api/transcribe',{method:'POST',headers:{'Content-Type':blob.type},body:blob});const d=await r.json();if(!r.ok)throw Error(d.error);
   const ta=$<HTMLTextAreaElement>(target);ta.value=(ta.value.trim()?ta.value.trim()+' ':'')+d.text;ta.dispatchEvent(new Event('input',{bubbles:true}));status.textContent=d.text?'Đã chuyển thành chữ. Kiểm tra và sửa nếu cần.':'Không nhận ra lời nói. Thử nói rõ hơn hoặc gõ nội dung.';}
  catch(err){status.textContent=err instanceof Error&&err.message?err.message:'Không chuyển được giọng nói. Bạn hãy gõ nội dung.';}finally{btn.disabled=false;}};
 recorder.start();btn.classList.add('recording');btn.setAttribute('aria-pressed','true');btn.setAttribute('aria-label','Dừng ghi âm');status.textContent='Đang nghe… Bấm lại nút micro để dừng.';recTimer=window.setTimeout(()=>recorder?.stop(),60000);}
document.querySelectorAll<HTMLButtonElement>('.mic-btn').forEach(b=>b.onclick=()=>{void toggleMic(b);});
document.querySelectorAll('.ctx').forEach(el=>el.addEventListener(el instanceof HTMLInputElement&&el.type!=='checkbox'?'input':'change',invalidate));
content.addEventListener('input',()=>{conversation.setText(content.value);source='Từ văn bản bạn nhập';confidence=100;invalidate();});['account','amount'].forEach(id=>$(id).addEventListener('input',invalidate));input('account').addEventListener('input',()=>{if(!$('account-error').hidden)fieldError('account-error',input('account'),accountError(input('account').value));});
// Tab Tải ảnh lên: ẩn ô dán văn bản; chữ đọc từ ảnh vẫn được điền ngầm vào ô này để phân tích.
function tab(image:boolean){$('image-area').hidden=!image;$('content').hidden=image;const meta=document.querySelector<HTMLElement>('.content-meta');if(meta)meta.hidden=image;$('image-tab').classList.toggle('selected',image);$('text-tab').classList.toggle('selected',!image);$('image-tab').setAttribute('aria-selected',String(image));$('text-tab').setAttribute('aria-selected',String(!image));}
/** Dòng tóm tắt của hộp "Điều nào đang xảy ra với bạn?": các tình huống đã tích. */
function updateSituationSummary(){const el=document.getElementById('situations-summary');if(!el)return;const picked=Array.from(document.querySelectorAll<HTMLInputElement>('#situations-dd input[type=checkbox]:checked')).map(i=>i.closest('label')?.textContent?.trim()||'').filter(Boolean);
 el.textContent=!picked.length?'Chưa chọn':picked.length===1?picked[0]:`Đã chọn ${picked.length}: ${picked[0]}…`;el.classList.toggle('has-value',picked.length>0);}
document.getElementById('situations-dd')?.addEventListener('change',updateSituationSummary);
document.getElementById('situations-dd')?.addEventListener('toggle',updateSituationSummary);
// Bấm ra ngoài thì đóng hộp thả xuống.
document.addEventListener('click',e=>{const d=document.getElementById('situations-dd') as HTMLDetailsElement|null;if(d?.open&&!d.contains(e.target as Node))d.open=false;});
$('image-tab').onclick=()=>tab(true);tab(!$('image-area').hidden);$('text-tab').onclick=()=>tab(false);
const conversation = createConversation($('conversation-tools'), invalidate, amountValue);
// Đưa hộp đồng ý cho AI đọc lên trước phần tải ảnh, dán văn bản (chỉ đổi vị trí, logic giữ nguyên).
{const box=document.querySelector('#conversation-tools .mm-consent');const head=Array.from(document.querySelectorAll('h4.sub-head')).find(h=>h.textContent?.includes('Tin nhắn, hóa đơn hoặc mã QR'));if(box&&head)head.before(box);}
input('amount').addEventListener('input',()=>conversation.preview());
function loadScenario(){if(busy)return;const value=$<HTMLSelectElement>('scenario').value;if(value===''){toast('Hãy chọn một tình huống trong danh sách.');return;}conversation.clear();const s=scenarios[Number(value)];const a=s.acct?{number:s.acct,bank:s.bank}:null;removeImage();input('account').value=a?.number||'1234567890';setBank(a?.bank||'Ngân hàng khác');setAmount(s.amount);content.value=s.text.replace('{STK}',a?.number||'');setContext(s);conversation.setText(content.value);confidence=s.name.includes('mờ')?30:100;source='Từ văn bản tình huống mẫu';invalidate();showResultView(false);goStep(3,false);recipientName=null;if(/^\d{6,19}$/.test(input('account').value)&&bankValue.value){precheck=null;precheckKey='';void lookupName().then(()=>{renderRecipientCard();void runPrecheck();});}else renderRecipientCard();toast('Đã nạp tình huống: '+s.name);const demoImages:Record<number,string>={1:'doi-stk.png',9:'giay-moi.jpg',10:'khop-stk.png'};
 const caseIndex=Number(value);
 if(demoImages[caseIndex]){
   tab(true);
   const kind=$<HTMLSelectElement>('chat-kind');
   kind.value=caseIndex===9?'document':'auto';
   kind.dispatchEvent(new Event('change'));
   const link=input('evidence-url');
   link.value=caseIndex===9?'https://dichvucong-hoanthue.example/ho-so':'';
   void loadSampleImage('/mau/'+demoImages[caseIndex],demoImages[caseIndex]);
 }else input('evidence-url').value='';
 if('qr' in s&&s.qr){tab(true);void loadSampleImage(s.qr,'qr-mau.png');}}
type Scenario=typeof scenarios[number];
function setContext(s:Scenario){const a:Answers={...emptyAnswers,...('answers' in s?s.answers as Partial<Answers>:{})};$<HTMLSelectElement>('purpose').value=a.purpose;$<HTMLSelectElement>('channel').value=a.channel;for(const [k] of situations)if(k!=='other')input('q-'+k.toLowerCase()).checked=!!(a as unknown as Record<string,boolean>)[k];input('q-other').checked=false;$('situation-other-box').hidden=true;input('phone').value='phone' in s?s.phone as string:'';if('link' in s&&s.link&&!content.value.includes(s.link as string))content.value+='\n'+s.link;}
async function loadSampleImage(url:string,name:string){try{const blob=await (await fetch(url)).blob();await readImages([new File([blob],name,{type:blob.type})]);}catch{toast('Không tải được ảnh mẫu.');}}
$('load-scenario').onclick=loadScenario;$('scenario').onchange=loadScenario;
/** Ảnh đã chọn dạng lưới, mỗi ảnh có nút x ở góc trên bên phải để bỏ riêng ảnh đó. */
function renderPreview(){const box=$('preview');box.innerHTML='';images.forEach((image,i)=>{const cell=document.createElement('div');cell.className='thumb';const img=document.createElement('img');img.src=image.url;img.alt='Ảnh '+(i+1)+' đã chọn';const x=document.createElement('button');x.type='button';x.className='thumb-x';x.setAttribute('aria-label','Xóa ảnh '+(i+1));x.textContent='×';x.onclick=()=>removeOneImage(i);cell.append(img,x);box.append(cell);});}
function removeOneImage(i:number){if(busy)return;const [gone]=images.splice(i,1);if(gone)URL.revokeObjectURL(gone.url);
 if(!images.length){removeImage();content.value='';confidence=100;source='Từ văn bản bạn nhập';count();invalidate();return;}
 // Nội dung còn nguyên bản máy đọc thì dựng lại từ các ảnh còn lại; người dùng đã sửa thì giữ nguyên.
 if(content.value===autoText){const pages=images.flatMap(im=>im.page?[im.page]:[]);content.value=autoText=pages.map(p=>p.text).join('\n\n');conversation.setPages(pages);}
 renderPreview();renderEdits();count();invalidate();}
/** Kiểm tra biên lai với người nhận đã nhập ở bước 1 (tính lại mỗi lần, vì người dùng có thể sửa bước 1 sau khi tải ảnh). */
function renderReceipts(){const t=transfer();const holder=recipientName&&recipientName.bank===t.bank&&recipientName.account===t.account?recipientName.name:null;
 $('receipt-check').innerHTML=receiptHtml(images.flatMap((image,i)=>image.kind==='document'&&image.page?.text?[{n:i+1,report:checkReceipt(parseReceipt(image.page.text),{...t,holder})}]:[]));}
function renderEdits(){renderReceipts();$('docai-check').innerHTML=docAiHtml(images.flatMap((image,i)=>(image.kind==='document'||image.kind==='post')&&image.docAi?[{n:i+1,r:image.docAi}]:[]));$('edit-check').innerHTML=editCheckHtml(images.flatMap((image,i)=>image.edit&&image.kind==='document'?[{n:i+1,check:image.edit}]:[]));}
function removeImage(){imageError='';$('edit-check').innerHTML='';$('receipt-check').innerHTML='';$('docai-check').innerHTML='';conversation.setText('');qr=null;$('qr-result').innerHTML='';for(const image of images)URL.revokeObjectURL(image.url);images.length=0;autoText='';input('image').value='';$('preview').innerHTML='';$('remove-image').hidden=true;$('rerun').hidden=true;}
$('remove-image').onclick=()=>{if(busy)return;removeImage();content.value='';confidence=100;source='Từ văn bản bạn nhập';$('content-source').textContent='Có thể sửa nội dung trước khi kiểm tra';invalidate();};
function setBusy(value:boolean){busy=value;document.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('button,input,select,textarea').forEach(el=>el.disabled=value);$('analyze').innerHTML=value?'Đang xử lý…':svg('search')+' Kiểm tra';}
const MAX_IMAGES=20;
async function readImages(files:File[],reread=false){if(busy)return;
 const valid=files.filter(f=>['image/png','image/jpeg','image/webp'].includes(f.type)&&f.size<=10*1024*1024);
 if(valid.length<files.length)toast('Đã bỏ qua ảnh sai định dạng hoặc vượt 10 MB.');
 if(!reread&&images.length+valid.length>MAX_IMAGES){toast(`Chỉ nhận tối đa ${MAX_IMAGES} ảnh. Bấm “Gỡ ảnh” để chọn lại.`);return;}
 if(!reread&&!valid.length)return;
 // Nội dung còn nguyên bản máy đọc thì được dựng lại; người dùng đã sửa thì giữ nguyên phần sửa.
 const untouched=images.length===0||content.value===autoText;
 const batch=reread?[...images]:valid.map(file=>({file,url:URL.createObjectURL(file),page:null as Page|null,confidence:0,senderName:'',kind:undefined as string|undefined,edit:undefined as EditCheck|undefined,docAi:undefined as DocAi|undefined}));
 if(!reread){if(!images.length)content.value='';for(const image of batch){images.push(image);}renderPreview();}
 $('remove-image').hidden=false;$('rerun').hidden=false;invalidate();setBusy(true);$('ocr-status').hidden=false;
 const errors:string[]=[];const added:Page[]=[];let engineName='AI đọc ảnh';
 try{for(const image of batch){const n=images.indexOf(image)+1;$('ocr-status').textContent=`Đang đọc ảnh ${n}/${images.length}…`;
  if(await decodeQr(image.file)&&!reread)continue;
  try{const response=await fetch('/api/ocr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...await prepareImage(image.file),economy:batch.length>1}),signal:AbortSignal.timeout(90000)});const data=await response.json();if(!response.ok)throw new Error(data.error||'OCR không khả dụng.');if(typeof data.text!=='string')throw new Error('Phản hồi OCR không hợp lệ.');
   const bitmap=await createImageBitmap(image.file);image.page={text:data.text.trim(),lines:Array.isArray(data.lines)?data.lines:[],width:bitmap.width};bitmap.close();
   image.senderName=typeof data.senderName==='string'?data.senderName:'';image.kind=data.kind==='document'?'document':data.kind==='post'?'post':'chat';image.docAi=undefined;image.confidence=Array.isArray(data.uncertain)&&data.uncertain.includes('account')?50:90;added.push(image.page);}
  catch(error){errors.push(`Ảnh ${n}: `+(error instanceof Error?error.message:'OCR không khả dụng.'));}}
  // Kiểm tra chữ bị chèn trên ảnh gốc (thử nghiệm, chạy trên trình duyệt): chỉ với ảnh AI đọc là hóa đơn, biên lai, giấy tờ.
  // Ảnh tin nhắn Messenger/Zalo chỉ dùng để đánh giá tình huống và đối chiếu tên, số tài khoản.
  for(const image of images){if(image.edit||image.kind!=='document')continue;$('ocr-status').textContent=`Đang kiểm tra chữ bị chèn ở ảnh ${images.indexOf(image)+1}/${images.length}…`;image.edit=await checkImageEdits(image.file);}
  // Ảnh do AI tạo và tra web đơn vị phát hành (chạy ngầm, chỉ với ảnh hóa đơn, biên lai; dịch vụ chưa cấu hình thì bỏ qua).
  for(const image of images){if(image.docAi||(image.kind!=='document'&&image.kind!=='post')||!image.page)continue;$('ocr-status').textContent=`Đang kiểm tra ảnh AI và tra cứu web ở ảnh ${images.indexOf(image)+1}/${images.length}…`;image.docAi=await runDocAi(image.file,image.page.text,image.kind);}
  renderEdits();
  // Nhiều mã QR: ưu tiên mã KHÁC tài khoản đang nhập để không che mất mã bị tráo.
  const codes:QrInfo[]=[];for(const image of images){const found=await decodeQr(image.file);if(found)codes.push(found);}
  const entered=input('account').value.trim();qr=codes.find(c=>c.account!==entered)??codes[0]??null;if(codes.some(c=>c.account===entered))session.qrFromImage=true;
  if(new Set(codes.map(c=>c.account)).size>1)errors.push('Các ảnh có mã QR khác tài khoản nhau, hãy kiểm tra từng mã.');
  const pages=images.flatMap(image=>image.page?[image.page]:[]);const read=images.filter(image=>image.page);
  if(untouched){content.value=autoText=pages.map(p=>p.text).join('\n\n');conversation.setPages(pages);}
  else if(added.length&&!reread){content.value=[content.value,...added.map(p=>p.text)].filter(Boolean).join('\n\n');conversation.setText(content.value);}
  if(read.length){imageError='';confidence=Math.min(...read.map(image=>image.confidence));source=`Từ ảnh · ${engineName} · chưa xác nhận`;$('content-source').textContent=`${engineName} · ${read.length} ảnh · Dòng “Bạn:” là tin của bạn, “Đối phương:” là tin người kia · Kiểm tra chữ, nhất là số tài khoản và số tiền`;}
  else if(errors.length&&!content.value.trim()){confidence=100;imageError=errors.map(e=>e.replace(/^Ảnh \d+: /,'')).filter((e,i,a)=>a.indexOf(e)===i).join(' ');}
  $('ocr-status').textContent=[added.length?(untouched||!reread?'Đã đọc ảnh. Hãy kiểm tra số tài khoản và số tiền trước khi đánh giá.':'Đã giữ nguyên nội dung bạn chỉnh sửa.'):'',codes.length?'Đã đọc mã QR chuyển khoản trong ảnh.'+(added.length?'':' Bấm “Đọc lại ảnh” nếu cần đọc thêm chữ.'):'',!added.length&&!codes.length&&!errors.length?'Chưa đọc được chữ. Hãy chọn ảnh rõ hơn hoặc dán nội dung.':'',senderNote(),...errors].filter(Boolean).join(' ');
 }finally{setBusy(false);renderQr();count();}
}
/** Chuẩn bị ảnh gửi AI đọc: ảnh dài được cắt thành vài đoạn chồng mép (giữ chữ đủ nét), kèm một bản nguyên đã thu nhỏ để đối chiếu. */
async function prepareImage(file:File):Promise<{tiles:string[];full:string}>{const bmp=await createImageBitmap(file);
 const draw=(sx:number,sy:number,sw:number,sh:number,scale:number)=>{const c=document.createElement('canvas');c.width=Math.round(sw*scale);c.height=Math.round(sh*scale);const g=c.getContext('2d')!;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,sx,sy,sw,sh,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.88);};
 try{const W=bmp.width,H=bmp.height;
  // Groq thu mỗi ảnh về khoảng 1,4 triệu điểm ảnh. Mỗi dải giữ dưới 1,3 triệu điểm ảnh sau khi phóng to,
  // nên phóng càng to thì dải càng thấp và càng nhiều dải. Chọn mức phóng lớn nhất (tối đa 1,8 lần) mà chỉ cần tối đa 2 dải chồng mép 20% (gói Groq miễn phí giới hạn 8.000 token mỗi phút; gói trả phí có thể tăng lên 3–4 dải để đọc nét hơn).
  const BUDGET=1.3e6,MAX_TILES=2;const plan=(s:number)=>{const outW=Math.min(W*s,2400);const sc=outW/W;const tileH=Math.min(H,Math.floor(BUDGET/outW/sc));return{sc,tileH,n:tileH>=H?1:Math.ceil((H-tileH)/(tileH*.8))+1};};
  let p=plan(1);for(let s=1.8;s>1;s-=.1){const q=plan(s);if(q.n<=MAX_TILES){p=q;break;}}
  if(p.n>MAX_TILES){const sc=Math.sqrt(BUDGET*MAX_TILES*.8/(W*H));p={sc,tileH:Math.min(H,Math.floor(BUDGET/(W*sc)/sc)),n:MAX_TILES};}
  const step=Math.max(1,Math.round(p.tileH*.8));const tiles:string[]=[];for(let y=0;;y+=step){const top=Math.min(y,H-p.tileH);tiles.push(draw(0,top,W,p.tileH,p.sc));if(top+p.tileH>=H||tiles.length>=MAX_TILES+1)break;}
  // Bản nguyên cho lượt đối chiếu: khoảng 0,55 triệu điểm ảnh (cũng dùng cho chế độ đọc nhanh khi tải nhiều ảnh) đọc số tài khoản, số tiền và link.
  return{tiles,full:draw(0,0,W,H,Math.min(1,Math.sqrt(5.5e5/(W*H))))};}finally{bmp.close();}}
/** Tên người nhắn đọc từ ảnh, so với chủ tài khoản đang nhập, kèm việc đối phương có xin tiền hay đưa số tài khoản không. */
function chatName():ChatName|null{const display=images.map(i=>i.senderName).find(Boolean);const holder=recipientName?.account===input('account').value.trim()?recipientName?.name:null;if(!display||!holder)return null;
 const other=content.value.split(/\r?\n/).filter(l=>/^Đối phương:/i.test(l.trim())).join('\n');const f=other.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase();
 const asksMoney=/muon|vay|ung truoc|chuyen (giup|ho|cho em|cho minh|gap)|ck (giup|ho|cho)|gui (giup|ho)|can gap|co \d+\s*(k|ng|tr|trieu)?\b.{0,25}(khong|khum|ko|k)\b|\d{6,19}|stk|so tai khoan/.test(f);
 return {display,holder,verdict:compareNames(display,holder).verdict,asksMoney};}
/** Tên người nhắn trong ảnh, so với tên chủ tài khoản đã tra ở bước 1. */
function senderNote(){const name=images.map(i=>i.senderName).find(Boolean);if(!name)return '';const holder=recipientName?.account===input('account').value.trim()?recipientName?.name:null;
 return holder?compareNames(name,holder).message:`Tên người nhắn trong ảnh: “${name}”.`;}
/** Đọc mã QR ngay trên trình duyệt, ảnh không rời máy. */
async function decodeQr(file:File):Promise<QrInfo|null>{try{const bmp=await createImageBitmap(file);const scale=Math.min(1,1600/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);const g=c.getContext('2d',{willReadFrequently:true})!;g.drawImage(bmp,0,0,c.width,c.height);const img=g.getImageData(0,0,c.width,c.height);const code=jsQR(img.data,img.width,img.height,{inversionAttempts:'attemptBoth'});return code?parseVietQR(code.data):null;}catch{return null;}}
function renderQr(){if(!qr){$('qr-result').innerHTML='';return;}const t=transfer();const differs=qr.account!==t.account||(t.bank&&t.bank!=='Ngân hàng khác'&&qr.bankCode!==t.bank);
 $('qr-result').innerHTML=`<div class="qr-box"><b>Mã VietQR trong ảnh</b><dl><div><dt>Ngân hàng</dt><dd>${escape(qr.bankCode)}</dd></div><div><dt>Số tài khoản</dt><dd>${escape(qr.account)}</dd></div>${qr.amount?`<div><dt>Số tiền</dt><dd>${money(qr.amount)}</dd></div>`:''}${qr.note?`<div><dt>Nội dung</dt><dd>${escape(qr.note)}</dd></div>`:''}</dl>${qr.crcValid?'':'<p class="qr-warn">Mã kiểm tra của QR không hợp lệ.</p>'}${differs?`<p class="qr-warn">${t.account?'Khác với tài khoản bạn đã nhập ở bước 1.':'Chưa có tài khoản ở bước 1.'}</p><button type="button" class="text-button" id="qr-fill">Điền thông tin từ QR vào bước 1</button>`:''}</div>`;
 $('qr-fill')?.addEventListener('click',()=>{if(!qr)return;session.qrFromImage=true;if(banks.some(b=>b.code===qr!.bankCode))setBank(qr.bankCode);input('account').value=qr.account;if(qr.amount)setAmount(qr.amount);invalidate();renderQr();toast('Đã điền từ mã QR. Hãy chắc chắn đây đúng là tài khoản người bán cung cấp.');});}
$('sample-qr').onclick=()=>{if(busy)return;void loadSampleImage('/mau/qr-khop.png','qr-mau.png');};
input('image').onchange=()=>{const files=Array.from(input('image').files??[]);input('image').value='';void readImages(files);};$('rerun').onclick=()=>{if(images.length)void readImages([],true);};
$('sample-image').onclick=async()=>{const i=Number($<HTMLSelectElement>('scenario').value||0);$<HTMLSelectElement>('scenario').value=String(i);loadScenario();const s=scenarios[i];content.value='';invalidate();const canvas=document.createElement('canvas');canvas.width=1100;canvas.height=650;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1100,650);ctx.fillStyle='#241921';ctx.font='bold 34px Arial';ctx.fillText('YÊU CẦU THANH TOÁN · DỮ LIỆU MẪU',50,65);ctx.font='30px Arial';let y=140;for(const line of s.text.split('\n')){const words=line.split(' ');let row='';for(const word of words){if(ctx.measureText(row+word).width>990){ctx.fillText(row,50,y);y+=48;row='';}row+=word+' ';}ctx.fillText(row,50,y);y+=52;}if(i===4){ctx.filter='blur(5px)';ctx.drawImage(canvas,0,0);ctx.filter='none';}canvas.toBlob(blob=>{if(blob)void readImages([new File([blob],'tinh-huong-mau.png',{type:'image/png'})]);},'image/png');};
const labels={unknown:'Chưa đủ thông tin',low:'Chưa thấy dấu hiệu rõ',review:'Cần xác minh thêm',danger:'Có dấu hiệu lừa đảo'};
function renderResult(result:Result,mode:string,question=false,trace='',missing:MissingFact[]=[]){
 const t=transfer();const lv=result.intervention;const txt=interventionText[lv];const bad=result.signals.filter(s=>!SAFE_CODES.includes(s.code));const good=result.signals.filter(s=>SAFE_CODES.includes(s.code));
 const steps=nextSteps(result.signals.map(s=>s.code),answers());const who=recipientName&&recipientName.account===t.account&&recipientName.name?recipientName.name:`${t.bank} · ******${t.account.slice(-4)}`;
 const amountMatch=result.candidateAmount===t.amount && t.amount>0;
 const lower=(s:string)=>s.charAt(0).toLowerCase()+s.slice(1);
 const mismatch=bad.find(s=>s.code==='ACCOUNT_MISMATCH');
 const lead=mismatch?mismatch.detail:lv==='verify'?`${txt.lead}: ${[...new Set(bad.map(s=>lower(s.title)))].join('; ')}.`:txt.lead;
 const priority=(code:string)=>code==='ACCOUNT_MISMATCH'?0:code==='CONVERSATION_REVIEW'?1:code.includes('DOMAIN')?2:3;
 bad.sort((a,b)=>priority(a.code)-priority(b.code));
 const sig=(s:Result['signals'][number])=>`<article><div class="signal-mark">${SAFE_CODES.includes(s.code)?svg('check'):svg('search')}</div><div><h5>${escape(s.title)}</h5><p>${escape(s.detail)}</p><span>${escape(s.source)}${s.source.includes('Lịch sử')?' (dữ liệu mô phỏng)':''}</span></div></article>`;
 const consentOff=getMe()&&!getMe()!.consentAnomaly?'<p class="small-print consent-off">Bạn chưa cho phép dùng lịch sử chuyển tiền, nên kết quả chưa so với thói quen của bạn.</p>':'';
 // Ảnh chưa đọc được mà kết quả ở mức 1: không ghi "Chưa thấy dấu hiệu lừa đảo" để người dùng không hiểu nhầm là đã kiểm tra nội dung.
 const unreadNone=!question&&lv==='none'&&!!imageError&&images.length>0&&!images.some(i=>i.page);
 const cls=question||unreadNone?'info':{none:'low',info:'info',verify:'review',pause:'danger'}[lv];
 let body='';
 // Hỏi lại đúng trường còn thiếu. Khi đồng thời có cảnh báo dừng, câu hỏi hiện bên dưới cảnh báo chứ không thay thế nó.
 const ask=missing[0];const askField=ask?.field??'account';
 const contextual=askField==='purpose'||askField==='receipt_confirmation';
 const clarifyBox=contextual?`<div class="clarify-box"><p>${escape(ask?.question??'')}</p><button class="secondary" id="clarify-context" type="button">Bổ sung thông tin</button> <button class="secondary" id="clarify-confirmed" type="button">Đã xác minh, kiểm tra lại</button></div>`:`<div class="clarify-box"><label for="clarify">${escape(ask?.question??'Số tài khoản trong ảnh là gì?')}</label><div class="clarify-row"><input id="clarify" inputmode="numeric" placeholder="${askField==='amount'?'Nhập số tiền trên phiếu, ví dụ 1500000':'Nhập đủ số tài khoản'}"><button class="secondary" id="clarify-submit" type="button">Đối chiếu lại</button></div></div>`;
 if(question)body=clarifyBox;
 else if(lv==='none'||lv==='info'){
  body=(lv==='info'?`<p class="info-line">${svg('search')}<span><b>${escape(bad[0].title)}.</b> ${escape(bad[0].detail)}</span></p>`:'')+(good.length?`<div class="evidence compact">${good.map(sig).join('')}</div>`:'')+consentOff
   +`<div class="pause-actions"><button type="button" class="primary" id="pay-full">Chuyển ${money(t.amount)} (mô phỏng)</button><button type="button" class="text-button" id="go-deeper">Kiểm tra kỹ hơn với tin nhắn, ảnh hoặc link</button></div>`;
 }else{
  body=`<div class="evidence"><h4>Lý do chính</h4>${bad.slice(0,2).map(sig).join('')}${bad.length>2||good.length?`<details class="mm-more-reasons"><summary>Xem thêm ${Math.max(0,bad.length-2)+good.length} thông tin</summary>${bad.slice(2).map(sig).join('')}${good.map(sig).join('')}</details>`:''}</div>${consentOff}<div class="next-step"><b>Nên làm gì</b>${steps.length>1?`<ol>${steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>`:`<p>${escape(steps[0])}</p>`}</div>${forecastNote(lv)}${foreseeSlot(lv)}`
   +(lv==='pause'?`<label class="confirmation pause-confirm"><input type="checkbox" id="pause-ok"> Tôi đã xác minh người nhận qua kênh chính thức và vẫn muốn chuyển.</label>`:'')
   +`<div class="pause-actions three"><button type="button" class="primary" id="recheck">Kiểm tra lại</button><button type="button" class="secondary" id="pay-part">Cọc một phần</button><button type="button" class="secondary" id="pay-full" ${lv==='pause'?'disabled':''}>Tiếp tục</button></div><div id="part-area"></div><button type="button" class="text-button" id="go-deeper">Thêm ảnh, tin nhắn hoặc link</button><button type="button" class="text-button report-open" id="report-open">Báo cáo lừa đảo</button><div id="report-area"></div>`;
 }
 $('result').innerHTML=`<div class="verdict ${cls}"><div class="verdict-icon">${lv==='none'&&!question&&!unreadNone?svg('check'):shield}</div><span>${question||unreadNone?'CHƯA ĐỦ THÔNG TIN':txt.badge.toUpperCase()}</span><h3>${unreadNone?'Chưa đủ thông tin để kết luận':question?(contextual?'Cần xác minh thêm':askField==='amount'?'Chưa đọc rõ số tiền':'Chưa đọc rõ số tài khoản'):mismatch?'Khoan chuyển '+money(t.amount)+' · Tài khoản trong yêu cầu khác lệnh chuyển':txt.title}</h3><p>${unreadNone?'Web chưa đọc được ảnh bạn gửi nên chưa kiểm tra được nội dung tin nhắn. Phần đối chiếu người nhận và số tiền chưa thấy điểm bất thường.':question?escape(ask?.detail??'Nhập lại số tài khoản nhìn thấy trong ảnh.'):escape(lead)}</p></div>${!question&&ask?`<p class="also-ask">${svg('search')}<span><b>Còn thiếu dữ kiện.</b> ${escape(ask.detail)}. Cảnh báo trên vẫn đúng dù bạn bổ sung.</span></p>`+clarifyBox:''}<p class="pay-summary">Chuyển <b>${money(t.amount)}</b> tới <b>${escape(who)}</b></p>${amountMatch?'<p>Số tiền trong bằng chứng khớp lệnh chuyển: '+money(t.amount)+'</p>':''}${!question&&imageError&&images.length&&!images.some(i=>i.page)?`<p class="image-unread">${svg('search')}<span><b>Chưa đọc được ảnh.</b> ${escape(imageError)} Kết quả dưới đây chỉ dựa trên thông tin bạn đã nhập; hãy dán nội dung tin nhắn để kiểm tra kỹ hơn.</span></p>`:''}${question?'':pinReplay()}${trace}${body}${question?'':extraActions(lv)}${images.length?'<details><summary>Xem ảnh đối chiếu</summary>'+images.map((image,n)=>'<img style="width:100%" src="'+escape(image.url)+'" alt="Ảnh yêu cầu thanh toán '+(n+1)+'">').join('')+'</details>':''}${bad.length&&t.bank==='ACB'?'<p><a href="https://acb.com.vn/tai-lieu-san-pham-khcn/canh-bao-cac-tinh-huong-lua-dao" target="_blank" rel="noopener noreferrer">Liên hệ ACB qua kênh chính thức</a></p>':''}<div class="agent-action">${svg('spark')}<span><small>${escape(mode)}</small></span></div>`;
 $('clarify-confirmed')?.addEventListener('click',()=>{confirmedContext.add(askField);void analyze();});
 $('clarify-context')?.addEventListener('click',()=>{showResultView(false);goStep(3);});
 if((question||ask)&&!contextual)$('clarify-submit').onclick=()=>{const v=input('clarify').value.trim().replace(/[.,\s]/g,'');
  if(askField==='amount'){if(!/^\d{4,12}$/.test(v)){toast('Nhập số tiền bằng chữ số, ví dụ 1500000.');return;}content.value+=`\nSố tiền: ${Number(v).toLocaleString('vi-VN')} đ`;}
  else{if(!/^\d{6,24}$/.test(v)){toast('Nhập số tài khoản từ 6 đến 24 chữ số.');return;}content.value=content.value.replace(/(?:STK|Số tài khoản|Tài khoản)\s*:\s*[^\n]*/i,'STK: '+v);if(!/STK:/i.test(content.value))content.value+='\nSTK: '+v;}conversation.setText(content.value);confidence=100;asked=true;count();void analyze();};
 $('go-deeper')?.addEventListener('click',()=>{showResultView(false);goStep(3);});
 $('recheck')?.addEventListener('click',()=>{showResultView(false);goStep(1);toast('Kiểm tra lại người nhận và số tiền.');});
 $('pause-ok')?.addEventListener('change',()=>{$<HTMLButtonElement>('pay-full').disabled=!input('pause-ok').checked;});
 $('pay-full')?.addEventListener('click',()=>{void doTransfer(t.amount);});
 $('pay-part')?.addEventListener('click',()=>{const suggest=Math.max(10000,Math.round(t.amount*0.3/10000)*10000);$('part-area').innerHTML=`<div class="part-box"><label for="part-amount">Số tiền cọc</label><div class="money-input"><input id="part-amount" type="text" inputmode="numeric" autocomplete="off" maxlength="17" value="${groupDigits(String(suggest))}"><span>đ</span></div><p class="small-print">Chỉ chuyển một phần trước, phần còn lại khi đã nhận hàng hoặc gặp trực tiếp.</p>${lv==='pause'?'<p class="small-print">Hãy xác minh người nhận trước khi chuyển bất kỳ khoản nào.</p>':''}<button type="button" class="primary" id="pay-part-go" ${lv==='pause'?'disabled':''}>Chuyển tiền cọc (mô phỏng)</button></div>`;
  if(lv==='pause')$('pause-ok').addEventListener('change',()=>{$<HTMLButtonElement>('pay-part-go').disabled=!input('pause-ok').checked;});
  $('pay-part-go').onclick=()=>{const v=Number(input('part-amount').value.replace(/\D/g,''));if(!(v>0)||v>t.amount||!Number.isInteger(v)){toast('Nhập số tiền cọc từ 1 đồng đến '+money(t.amount)+'.');return;}void doTransfer(v);};formatMoneyInput(input('part-amount'));input('part-amount').focus();});
 if($('report-open'))$('report-open').onclick=openReport;
 if(!question){bindExtraActions();bindForesee(result);bindPinReplay();setupSpeech(lv);}
}
// ---- Dự đoán bước tiếp theo của đối tượng (chỉ ở mức "Cần xác minh thêm" và "Có dấu hiệu lừa đảo", khi đã có thêm ảnh, tin nhắn hoặc bối cảnh)
let foreseeCache:{key:string;data:Foresee}|null=null;
type Foresee={scenario:string;steps:{tactic:string;say:string;why:string}[];tests:{send:string;scamReply:string;realReply:string;meaning:string}[];avoid:string[]};
function hasExtraContext(){return !!content.value.trim()||images.length>0||!!$<HTMLSelectElement>('purpose').value||!!$<HTMLSelectElement>('channel').value||document.querySelectorAll('.ctx:checked').length>0;}
function foreseeSlot(lv:string){if((lv!=='verify'&&lv!=='pause')||!hasExtraContext())return '';
 return `<div class="foresee" id="foresee"><button type="button" class="secondary foresee-btn" id="foresee-btn">${svg('spark')}Dự đoán đối tượng sẽ làm gì tiếp</button><p class="small-print">AI đoán thủ đoạn tiếp theo và gợi ý tin nhắn để bạn thử phản ứng của người kia.</p></div>`;}
function amountBand(v:number){return v<500000?'dưới năm trăm nghìn đồng':v<5000000?'từ năm trăm nghìn đến dưới năm triệu đồng':v<50000000?'từ năm triệu đến dưới năm mươi triệu đồng':'từ năm mươi triệu đồng trở lên';}
function foreseePayload(result:Result){const noDigit=(s:string)=>!/\d/.test(s);
 const label=(id:string)=>{const sel=$<HTMLSelectElement>(id);if(!sel.value)return undefined;if(sel.value==='other'){const r=resolved[id as 'purpose'|'channel'];return r&&r.code!=='other'?r.label:undefined;}return sel.selectedOptions[0]?.textContent?.trim()||undefined;};
 const situations=Array.from(document.querySelectorAll<HTMLInputElement>('.ctx:checked')).map(c=>c.closest('label')?.textContent?.trim()||'').filter(s=>s&&noDigit(s)).slice(0,20);
 const context:Record<string,unknown>={};const p=label('purpose'),c=label('channel');if(p&&noDigit(p))context.purpose=p;if(c&&noDigit(c))context.channel=c;if(situations.length)context.situations=situations;
 const signals=[...new Map(result.signals.filter(s=>!SAFE_CODES.includes(s.code)&&noDigit(s.title)).map(s=>[s.code,{code:s.code,title:s.title}])).values()].slice(0,30);
 return {level:result.intervention,signals,context,turns:conversation.maskedForAI(),amountBand:amountBand(transfer().amount)};}
function renderForesee(d:Foresee,usedChat:boolean){const box=$('foresee');
 box.innerHTML=`<h4>Đối tượng có thể làm gì tiếp</h4>${d.scenario?`<p class="foresee-scenario">${escape(d.scenario)}</p>`:''}<ol class="foresee-steps">${d.steps.map(s=>`<li><b>${escape(s.tactic)}</b><span class="foresee-say">Có thể nhắn: “${escape(s.say)}”</span><small>${escape(s.why)}</small></li>`).join('')}</ol>`
  +`<h4>Thử nhắn lại để kiểm tra</h4>${d.tests.map((x,i)=>`<div class="foresee-test"><p class="foresee-label">Bạn nhắn</p><p class="foresee-send">${escape(x.send)}</p><button type="button" class="text-button foresee-copy" data-i="${i}">Sao chép tin nhắn</button><p><b>Nếu người kia trả lời kiểu:</b> “${escape(x.scamReply)}”</p><p class="foresee-meaning">${escape(x.meaning)}</p><p class="foresee-real"><b>Người thật thường sẽ:</b> ${escape(x.realReply)}</p></div>`).join('')}`
  +(d.avoid.length?`<h4>Không nên làm</h4><ul class="foresee-avoid">${d.avoid.map(a=>`<li>${escape(a)}</li>`).join('')}</ul>`:'')
  +`<p class="small-print">Gợi ý do AI tạo từ nội dung đã che số tài khoản, số điện thoại và link. Đây là dự đoán, không thay cho việc gọi điện xác minh trực tiếp.${usedChat?'':' Tích “Cho AI đọc các thông tin cá nhân” ở phần Kiểm tra kỹ hơn để gợi ý sát với tin nhắn hơn.'}</p>`;
 box.querySelectorAll<HTMLButtonElement>('.foresee-copy').forEach(b=>b.onclick=async()=>{const text=d.tests[Number(b.dataset.i)].send;try{await navigator.clipboard.writeText(text);toast('Đã sao chép tin nhắn.');}catch{toast('Chưa sao chép được, hãy chọn và sao chép thủ công.');}});}
function bindForesee(result:Result){const btn=document.getElementById('foresee-btn') as HTMLButtonElement|null;if(!btn)return;
 btn.onclick=async()=>{const payload=foreseePayload(result);const key=JSON.stringify(payload);const usedChat=payload.turns.length>0;
  if(foreseeCache?.key===key){renderForesee(foreseeCache.data,usedChat);return;}
  btn.disabled=true;const old=btn.innerHTML;btn.innerHTML=svg('search')+'AI đang phân tích tình huống…';
  try{const r=await fetch('/api/foresee',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(50000)});const d=await r.json().catch(()=>({}));
   if(!r.ok||!Array.isArray(d.steps)||!Array.isArray(d.tests))throw Error(d.error||'AI chưa đưa ra được gợi ý. Hãy thử lại sau ít giây.');
   foreseeCache={key,data:d as Foresee};foreseeFor=transfer().bank+':'+transfer().account;renderForesee(d as Foresee,usedChat);}
  catch(e){btn.disabled=false;btn.innerHTML=old;toast(e instanceof Error&&e.message!=='signal timed out'?e.message:'AI phản hồi quá lâu. Hãy thử lại.');}};}
// ---- Ghim lời dự đoán vào người nhận, nhắc lại khi chuyển thêm cho chính người đó (tài liệu PAUSE AI, Scam Forecast)
let pinNow:{time:string;lines:string[];source:string}|null=null;
let foreseeFor='';
/** Lời dự đoán theo "bất biến" của lừa đảo chuyển khoản, dùng khi chưa có dự đoán của AI. Không chứa chữ số. */
function invariantLines():string[]{const p=answers().purpose as string;
 const first=p==='deposit'?'Xin thêm tiền trước khi bạn được xem phòng, xem xe hay nhận dịch vụ: phí giữ chỗ, phí hợp đồng, tiền cọc bổ sung.'
  :p==='secondhand'||p==='shopping'?'Xin thêm tiền trước khi bạn nhận được hàng: phí ship, phí bảo hiểm đơn hàng, lỗi chuyển khoản cần chuyển lại.'
  :p==='family'||p==='online_friend'||p==='medical'?'Nhờ chuyển thêm một khoản nữa, hoặc nhờ chuyển vào một tài khoản khác với lý do tài khoản cũ bị lỗi.'
  :'Xin thêm tiền với một lý do mới: lỗi chuyển khoản, phí xác nhận, phí mở khóa, tiền bảo đảm.';
 return [first,'Hối thúc bạn chuyển ngay, không để bạn có thời gian hỏi người khác.','Né khi bạn đề nghị gọi điện, gọi video hoặc gặp trực tiếp.'];}
/** Sau khi người dùng vẫn chuyển ở mức "Cần xác minh thêm" hoặc "Có dấu hiệu lừa đảo": ghim lời dự đoán vào người nhận. */
async function pinForecast(r:Result){if(r.intervention!=='verify'&&r.intervention!=='pause')return;const t=transfer();
 const ai=foreseeCache&&foreseeFor===t.bank+':'+t.account?foreseeCache.data.steps.slice(0,3).map(s=>`${s.tactic}: “${s.say}”`).filter(l=>!/\d/.test(l)&&l.length<=240):[];
 const lines=ai.length>=2?ai:invariantLines();
 try{await fetch('/api/me/pins',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bank:t.bank,account:t.account,lines,source:ai.length>=2?'ai':'rule'})});}catch{}}
/** Lời dự đoán nói trước ở mức cảnh báo; chính lời này được ghim vào người nhận nếu người dùng vẫn chuyển. */
function forecastNote(lv:string){if((lv!=='verify'&&lv!=='pause')||pinNow)return '';
 return `<section class="forecast-note"><h4>Nếu đây là lừa đảo, người nhận sẽ</h4><ul>${invariantLines().map(l=>`<li>${escape(l)}</li>`).join('')}</ul><p class="small-print">Nếu bạn vẫn chuyển, chúng tôi sẽ ghi nhớ lời này và nhắc lại nếu bạn chuyển thêm cho chính người này.</p></section>`;}
function pinReplay(){if(!pinNow)return '';const d=new Date(pinNow.time);const when=d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})+' ngày '+d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'});
 return `<section class="pin-replay" id="pin-replay"><p class="pin-eyebrow">Lời dự đoán đã ghim · ${escape(when)}</p><h4>Lần trước, chúng tôi đã nói trước</h4><p>Bạn đã chuyển cho người nhận này khi web đang cảnh báo. Khi đó chúng tôi nói: <b>nếu đây là lừa đảo</b>, người nhận sẽ:</p><ul>${pinNow.lines.map(l=>`<li>${escape(l)}</li>`).join('')}</ul><p class="pin-now">Bây giờ bạn đang chuyển thêm cho chính người này. Nếu họ vừa làm đúng như trên, khả năng bạn đang bị lừa rất cao. Đừng chuyển thêm cho tới khi gọi được cho họ bằng số điện thoại bạn đã biết.</p><div class="pin-actions"><button type="button" class="primary" id="pin-report">Đúng vậy, báo cáo lừa đảo</button><button type="button" class="text-button" id="pin-dismiss">Không, đây là khoản đã thỏa thuận</button></div></section>`;}
function bindPinReplay(){const t=transfer();
 document.getElementById('pin-report')?.addEventListener('click',()=>{openReport();document.getElementById('report-area')?.scrollIntoView({block:'center'});});
 document.getElementById('pin-dismiss')?.addEventListener('click',async()=>{try{await fetch('/api/me/pins/remove',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bank:t.bank,account:t.account})});}catch{}pinNow=null;document.getElementById('pin-replay')?.remove();toast('Đã bỏ ghim lời dự đoán cho người nhận này.');});}
// ---- Model suy luận chính phân tích bối cảnh từ 3 hộp thả xuống (mục đích, kênh liên lạc, tình huống)
function situationPayload(result:Result){
 const label=(id:string)=>{const sel=document.getElementById(id) as HTMLSelectElement|null;if(!sel||!sel.value)return undefined;if(sel.value==='other'){const r=resolved[id as 'purpose'|'channel'];return r&&r.code!=='other'?r.label:undefined;}return sel.selectedOptions[0]?.textContent?.trim()||undefined;};
 const note=(id:string)=>{const v=(document.getElementById(id) as HTMLTextAreaElement|null)?.value.trim();return v?v.slice(0,300):undefined;};
 const situationsPicked=Array.from(document.querySelectorAll<HTMLInputElement>('#situations-dd input[type=checkbox]:checked')).map(i=>i.closest('label')?.textContent?.trim()||'').filter(Boolean).slice(0,20);
 const notes:Record<string,string>={};const np=note('purpose-other'),nc=note('channel-other'),ns=note('situation-other');
 if(np&&$<HTMLSelectElement>('purpose').value==='other')notes.purpose=np;if(nc&&$<HTMLSelectElement>('channel').value==='other')notes.channel=nc;if(ns&&input('q-other')?.checked)notes.situation=ns;
 const signals=[...new Map(result.signals.filter(s=>!SAFE_CODES.includes(s.code)).map(s=>[s.code,{code:s.code,title:s.title.slice(0,160)}])).values()].slice(0,40);
 const body={purpose:label('purpose'),channel:label('channel'),situations:situationsPicked,notes,signals,level:result.intervention};
 return body.purpose||body.channel||situationsPicked.length||Object.keys(notes).length?body:null;}
/** Gửi bối cảnh cho model suy luận; điều đáng lo (đã kiểm tra bám đúng mục người dùng chọn) được thêm vào kết quả. */
async function situationAI(result:Result):Promise<boolean>{const payload=situationPayload(result);if(!payload)return false;
 try{const r=await fetch('/api/situation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(28000)});const d=await r.json().catch(()=>({}));
  if(!r.ok||d.mode!=='model')return false;
  const concerns=(Array.isArray(d.concerns)?d.concerns:[]) as {item:string;why:string}[];
  if(concerns.length){
   if(result.level==='low'||result.level==='unknown')result.level='review';
   if(result.intervention==='none'||result.intervention==='info')result.intervention='verify';
   for(const c of concerns)result.signals.push({code:'SITUATION_REVIEW',title:`Bối cảnh đáng lo: ${c.item.length>70?c.item.slice(0,70)+'…':c.item}`,detail:c.why,source:`AI phân tích bối cảnh giao dịch · ${d.model||'mô hình AI'}`});}
  return true;}catch{return false;}}
// ---- Đọc to bản phân tích (giọng tiếng Việt có sẵn trên máy, frontend/src/speak.ts)
const SPEAKER='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const STOP='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>';
function setupSpeech(lv:string){stopSpeaking();const verdict=document.querySelector<HTMLElement>('#result .verdict');if(!verdict)return;
 const btn=document.createElement('button');btn.type='button';btn.className='tts-btn';verdict.append(btn);verdict.classList.add('has-tts');
 const show=(on:boolean)=>{btn.innerHTML=on?STOP:SPEAKER;btn.setAttribute('aria-label',on?'Dừng đọc':'Nghe đọc kết quả');btn.title=on?'Dừng đọc':'Nghe đọc kết quả';btn.classList.toggle('on',on);};
 const play=()=>speak(resultScript($('result')),show);
 btn.onclick=()=>{if(isSpeaking()){stopSpeaking();return;}if(!play())toast('Máy bạn chưa có giọng đọc tiếng Việt. Hãy cài giọng tiếng Việt trong cài đặt chuyển văn bản thành giọng nói.');};
 show(false);
 // Tự đọc khi có cảnh báo; danh sách giọng có thể nạp chậm nên thử lại một lần.
 if(lv==='verify'||lv==='pause'){if(canSpeakVietnamese())play();else setTimeout(()=>{if(canSpeakVietnamese()&&document.body.contains(btn))play();},600);}}
async function analyze(){stopSpeaking();if(busy)return;tx=null;$('review').innerHTML='';const token=++version;setBusy(true);$('result').innerHTML='<div class="waiting">'+svg('search')+'<h3>Đang đối chiếu</h3><p>'+(conversation.consented()?'Đối chiếu tài khoản, rồi AI đọc nội dung. Có thể mất đến 20 giây.':'Đối chiếu tài khoản và số tiền.')+'</p></div>';
 const confirmed = conversation.confirmedText();
 const evidenceText = [confirmed ?? content.value,input('evidence-url').value.trim()].filter(Boolean).join('\n');
 recipient=null;sender=null;trustedNow=false;pinNow=null;phoneHit=null;socialHit=null;domainHits=[];linkChecks=[];const t=transfer();{const k=t.bank+':'+t.account;attemptCount.set(k,(attemptCount.get(k)||0)+1);session.attempts=attemptCount.get(k)!;}const phone=input('phone').value.trim()||conversation.phone();const domains=extractDomains(evidenceText).map(d=>d.replace(/#apk$/,'')).filter(d=>/^[a-z0-9.-]{3,100}$/.test(d)).slice(0,10);
 const body:Record<string,unknown>={};if(/^\d{6,24}$/.test(t.account)&&t.bank){body.bank=t.bank;body.account=t.account;if(t.amount>0&&Number.isInteger(t.amount))body.amount=t.amount;}if(/^\+?[\d .-]{8,16}$/.test(phone))body.phone=phone;if(domains.length)body.domains=domains;
 {const sl=input('social').value.trim();if(sl&&checkSocialLink(sl).key)body.social=sl;}
 if(Object.keys(body).length)try{const r=await fetch('/api/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(r.ok){const d=await r.json();recipient=d.recipient||null;sender=d.sender||null;trustedNow=!!d.trusted;pinNow=d.pin||null;phoneHit=d.phone||null;socialHit=d.social||null;domainHits=d.domains||[];}}catch{}
 linkChecks=await checkLinks(linkTargets(evidenceText));
 for(const kind of ['purpose','channel','situation'] as const){const sel=kind==='situation'?(input('q-other').checked?'other':''):$<HTMLSelectElement>(kind).value,txt=$<HTMLTextAreaElement>(kind+'-other').value.trim();resolved[kind]=undefined;
  if(sel==='other'&&txt){try{const r=await fetch('/api/interpret',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,text:txt})});resolved[kind]=r.ok?await r.json():interpretByRules(kind,txt);}catch{resolved[kind]=interpretByRules(kind,txt);}
   const it=resolved[kind]!;const el=$(kind+'-other-interp');el.hidden=false;el.textContent=it.code==='other'?'Chưa xếp được vào nhóm nào; nội dung vẫn được ghi nhận.':`Ứng dụng hiểu là: ${it.label}${it.mode==='model'?' (mô hình AI)':' (quy tắc từ khóa)'}`;}}
 if(token!==version){setBusy(false);return;}
 let result=compareTransfer(t,evidenceText,confirmed === null ? source : 'Hội thoại đã xác nhận',recipient,context());
 conversation.review(result);
 result.missing=result.missing.filter(fact=>!confirmedContext.has(fact.field));
 const route = verificationRoute({ confirmedConversation: confirmed !== null, hasQr: Boolean(qr), confidence, text: content.value, missing: result.missing });
 // Ảnh đọc kém mà chưa có hội thoại xác nhận: chưa đủ cơ sở để AI đọc, chỉ hỏi lại như trước.
 const runAi=aiAllowed(route,confirmed!==null);if(!runAi&&result.intervention!=='pause'){result.level='unknown';result.signals=[];}
 const ruleCodes=result.signals.map(s=>s.code);
 // Phân tích đoạn chat và phân tích bối cảnh 3 hộp thả xuống chạy song song.
 const [ai,sitOk]=runAi?await Promise.all([conversation.enrich(result),situationAI(result)]):[null,false];
 // "Có cần dừng ngay?" được quyết định trước "có cần hỏi thêm?": cảnh báo dừng không bị câu hỏi che mất.
 const outcome=decideOutcome(route,result.intervention);const question=outcome.show==='clarify';if(question&&runAi)result.level='unknown';
 const aiOk=ai?.status==='ok'||sitOk;
 if(token===version){current=result;$('mode').innerHTML=svg('spark')+(aiOk?'Mô hình AI':'Kiểm tra theo quy tắc');setBusy(false);renderResult(result,aiOk?'Mô hình AI · Phân tích nội dung':'Kiểm tra theo quy tắc',question,''/* Không hiện khối "Mức bằng chứng" và các bước AI cho người dùng; bằng chứng AI vẫn nằm trong phần Lý do chính. */,outcome.ask?result.missing:[]);
 showResultView(true);if(!question)void recordCheck(result);return;}setBusy(false);
}
// ---- Dạng từng bước, giống ứng dụng trên điện thoại
const stepNames=['Người nhận','Số tiền','Kiểm tra kỹ hơn'];let step=1;
function goStep(n:number,focus=true){step=Math.max(1,Math.min(3,n));document.querySelectorAll<HTMLElement>('.wizard-step').forEach(s=>s.hidden=Number(s.dataset.step)!==step);
 $('wizard-count').textContent=step<3?`${step} / 2`:'Thêm';$('wizard-count').setAttribute('aria-label',step<3?`Bước ${step} trên 2: ${stepNames[step-1]}`:'Bước kiểm tra kỹ hơn, không bắt buộc');$('wizard-hint').textContent=step===1?'Bấm “Tiếp tục” để nhập số tiền.':step===2?'Xem kết quả tra cứu bên dưới tên người nhận.':'Bấm nút trên để xem lại kết quả với thông tin mới.';$('wizard-fill').style.width=`${step<3?step/2*100:100}%`;
 $<HTMLButtonElement>('wizard-back').disabled=step===1;$('wizard-next').hidden=step===3;$('add-proof').hidden=true;$('wizard-next').innerHTML=step===2?'Xem kết quả kiểm tra':'Tiếp tục';$('analyze').hidden=step!==3;
 if(focus){$('transfer-form').scrollIntoView({block:'start',behavior:'smooth'});(document.querySelector<HTMLElement>(`.wizard-step[data-step="${step}"] h3`))?.focus({preventScroll:true});}}
function fieldError(id:string,inputEl:HTMLElement,msg:string){const e=$(id);e.textContent=msg;e.hidden=!msg;inputEl.setAttribute('aria-invalid',String(!!msg));}
/** Số tài khoản: chỉ chữ số (cho phép gõ kèm dấu cách), 6–19 số, không phải toàn một chữ số lặp lại. */
function accountError(raw:string){const v=raw.replace(/\s/g,'');if(!v)return 'Nhập số tài khoản người nhận.';if(!/^\d+$/.test(v))return 'Số tài khoản chỉ gồm chữ số.';if(v.length<6||v.length>19)return 'Số tài khoản phải có từ 6 đến 19 chữ số.';if(/^(\d)\1+$/.test(v))return 'Số tài khoản không hợp lệ.';return '';}
function stepValid(){if(step===1){const bankMsg=bankValue.value?'':'Chọn ngân hàng nhận trong danh sách.';fieldError('bank-error',bankSearch,bankMsg);const a=input('account');const accMsg=accountError(a.value);fieldError('account-error',a,accMsg);
 if(bankMsg){bankSearch.focus();return false;}if(accMsg){a.focus();return false;}a.value=a.value.replace(/\s/g,'');}
 if(step===2){const a=input('amount');const v=amountValue();const bal=getMe()?.balance??Infinity;const msg=!(v>0)||!Number.isInteger(v)?'Nhập số tiền muốn chuyển.':v>bal?`Số dư mô phỏng không đủ. Bạn đang có ${money(bal)}.`:'';fieldError('amount-error',a,msg);if(msg){a.focus();return false;}}return true;}
let recipientName:{bank:string;account:string;name:string|null;failed?:boolean}|null=null;
/** Tra tên chủ tài khoản (như ứng dụng ngân hàng). Không tìm thấy vẫn cho đi tiếp vì có thể là người nhận ngoài kho demo. */
async function lookupName(){const bank=bankValue.value,account=input('account').value.trim();if(recipientName&&!recipientName.failed&&recipientName.bank===bank&&recipientName.account===account)return;
 const btn=$<HTMLButtonElement>('wizard-next');btn.disabled=true;btn.textContent='Đang tra tên người nhận…';
 try{const r=await fetch('/api/account-name',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bank,account})});const d=await r.json();if(!r.ok)throw Error(d.error);if(!('name' in d))throw Error();recipientName={bank,account,name:d.name??null};renderReceipts();}
 catch(err){recipientName={bank,account,name:null,failed:true};if(err instanceof Error&&err.message&&!/JSON|token/i.test(err.message))toast(err.message);}
 finally{btn.disabled=false;btn.innerHTML=step===2?'Xem kết quả kiểm tra':'Tiếp tục';}}
// ---- Kết quả tra cứu bên dưới thông tin người nhận
type Precheck={tone:'neutral'|'caution'|'error';title:string;detail:string;source?:string};
let precheck:Precheck|null=null;let precheckKey='';

async function runPrecheck(){
 const t=transfer();
 if(!/^\d{6,19}$/.test(t.account)||!t.bank)return;
 const key=t.bank+':'+t.account+':'+t.amount;
 if(key===precheckKey)return;
 precheckKey=key;
 let result:Precheck;
 try{
  const r=await fetch('/api/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bank:t.bank,account:t.account,amount:t.amount||10000})});
  if(!r.ok)throw Error();
  const {recipient,sender,trusted}=await r.json() as {recipient:RecipientStatus|null;sender:SenderFeatures|null;trusted:boolean};
  if(recipient?.userReports){
   result={tone:'caution',title:'Tài khoản này có báo cáo chưa xác minh',detail:'Xác nhận lại số tài khoản qua kênh bạn đã biết trước khi chuyển.',source:'Báo cáo cộng đồng trong bản thử nghiệm'};
  }else if(recipient?.flagged){
   result={tone:'caution',title:'Tài khoản này có cảnh báo rủi ro',detail:'Xác nhận lại số tài khoản qua kênh bạn đã biết trước khi chuyển.',source:'Dữ liệu cảnh báo mô phỏng'};
  }else if(trusted){
   result={tone:'neutral',title:'Người nhận bạn đã đánh dấu tin cậy',detail:'Nếu có yêu cầu đổi số tài khoản, hãy gọi lại để xác nhận.',source:'Danh sách tin cậy của bạn'};
  }else if(sender?.familiarity==='new'){
   result={tone:'neutral',title:'Bạn chưa từng chuyển cho người nhận này',detail:'Đối chiếu tên và số tài khoản với thông tin bạn đã xác minh.',source:'Lịch sử chuyển tiền mô phỏng của bạn'};
  }else{
   result={tone:'neutral',title:'Chưa thấy cảnh báo trong dữ liệu mẫu',detail:'Đối chiếu tên và số tài khoản trước khi chuyển.',source:'Dữ liệu cảnh báo mô phỏng'};
  }
 }catch{
  result={tone:'error',title:'Chưa tra được dữ liệu cảnh báo',detail:'Bạn có thể thử tra cứu lại hoặc kiểm tra bằng ảnh và tin nhắn.'};
 }
 if(precheckKey!==key)return;
 precheck=result;
 renderPrecheck();
}

function renderPrecheck(){
 const status=$('recipient-check-status');
 if(!status)return;
 const p=precheck;
 const retry=$<HTMLButtonElement>('recipient-check-retry');
 status.className='recipient-check-status '+(p?.tone??'neutral');
 $('recipient-check-title').textContent=p?.title??'Đang tra dữ liệu cảnh báo…';
 $('recipient-check-detail').textContent=p?.detail??'';
 $('recipient-check-source').textContent=p?.source?'Nguồn · '+p.source:'';
 retry.hidden=p?.tone!=='error';
 retry.disabled=p?.tone!=='error';
}

function renderRecipientCard(){
 const r=recipientName;
 const card=$('recipient-card');
 if(!r){card.innerHTML='';return;}
 const bank=banks.find(x=>x.code===r.bank);
 card.innerHTML=`<div class="mm-rc-head"><div class="rc-main"><b class="rc-name">${escape(r.name??'Chưa có tên người nhận')}</b><span class="rc-acct">${escape(bank?.code??r.bank)} · ${escape(r.account)}</span></div><button type="button" class="text-button rc-change" id="rc-change">Sửa người nhận</button></div>
 <section class="recipient-check" aria-labelledby="recipient-check-title">
  <div class="recipient-check-status" id="recipient-check-status" role="status">
   <h4 id="recipient-check-title"></h4>
   <p id="recipient-check-detail"></p>
   <p id="recipient-check-source"></p>
  </div>
  <div class="recipient-check-actions">
   <button type="button" class="recipient-check-button" id="recipient-check-more">Kiểm tra thêm bằng ảnh hoặc tin nhắn</button>
   <button type="button" class="text-button" id="recipient-check-retry" hidden>Tra cứu lại</button>
  </div>
 </section>`;
 $('rc-change').onclick=()=>{goStep(1);input('account').focus();};
 $('recipient-check-more').onclick=()=>{
  if(!stepValid())return;
  goStep(3);
  tab(true);
  $('image-tab').focus({preventScroll:true});
 };
 const retry=$<HTMLButtonElement>('recipient-check-retry');
 retry.onclick=()=>{
  precheckKey='';
  precheck=null;
  $('recipient-check-more').focus();
  renderPrecheck();
  void runPrecheck();
 };
 renderPrecheck();
}
{let timer=0;input('amount').addEventListener('input',()=>{clearTimeout(timer);timer=window.setTimeout(()=>{void runPrecheck();},500);});}
document.querySelectorAll<HTMLButtonElement>('.mm-chips button').forEach(b=>b.onclick=()=>{input('transfer-note').value=b.dataset.note!;});

async function nextStep(){if(!stepValid())return;if(step===1){await lookupName();
 // Không tìm thấy tài khoản (hoặc chưa tra được) thì giữ ở bước 1, yêu cầu kiểm tra lại: không cho nhập số tiền.
 const r=recipientName;const acc=input('account');
 if(!r||!r.name){const bankName=bankLabel(bankValue.value)||'ngân hàng đã chọn';
  fieldError('account-error',acc,r?.failed?'Chưa tra được tài khoản do lỗi kết nối. Thử lại sau ít giây.':`Không tìm thấy số tài khoản này tại ${bankName}. Kiểm tra lại số tài khoản và ngân hàng nhận.`);
  recipientName=null;acc.focus();return;}
 precheck=null;precheckKey='';renderRecipientCard();goStep(2);void runPrecheck();return;}if(step===2)void analyze();}
$('add-proof').onclick=()=>{if(input('amount').value.trim()) goStep(3);else input('amount').focus();};
$('wizard-next').onclick=()=>{void nextStep();};$('wizard-back').onclick=()=>goStep(step-1);
document.querySelectorAll<HTMLElement>('.wizard-step h3').forEach(h=>h.tabIndex=-1);
function showResultView(on:boolean){if(!on)stopSpeaking();$('workspace').classList.toggle('show-result',on);if(on){$('workspace').scrollIntoView({block:'start',behavior:'instant'});$('edit-again').focus({preventScroll:true});}}
$('edit-again').onclick=()=>{showResultView(false);goStep(2);};
goStep(1,false);
$('transfer-form').onsubmit=e=>{e.preventDefault();if(step<3){void nextStep();return;}void analyze();};
async function doTransfer(amount:number){if(!current)return;const t=transfer();
 try{const r=await fetch('/api/me/simulate-transfer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount,bank:t.bank,account:t.account,checkId})});const d=await r.json();if(!r.ok){toast(d.error||'Không mô phỏng được giao dịch.');return;}const u=getMe();if(u)setMe({...u,balance:d.balance,historyCount:d.historyCount});void pinForecast(current);}catch{toast('Không kết nối được máy chủ.');return;}
 tx={id:`SIM-${crypto.randomUUID().slice(0,8).toUpperCase()}`,time:new Date().toISOString(),transfer:{...t,amount},signals:current.signals};
 document.querySelectorAll('.pause-actions,#part-area,#go-deeper,.pause-confirm').forEach(e=>e.remove());const risky=current.signals.some(s=>!SAFE_CODES.includes(s.code));resetSession();
 $('review').innerHTML=`<div class="review-box"><div class="eyebrow">GIAO DỊCH MÔ PHỎNG HOÀN TẤT</div><h4>${money(amount)}</h4><p>Mã giao dịch: <code>${tx.id}</code></p><p class="small-print">Không có tiền thật nào được chuyển. Giao dịch được ghi vào lịch sử mô phỏng của bạn.</p>${risky?'<label class="confirmation"><input type="checkbox" id="confirm"> Tôi nghi ngờ giao dịch này và xác nhận đề nghị lập bản nháp tra soát.</label><button class="primary" id="create-case" disabled>Báo giao dịch đáng ngờ</button>':''}<button type="button" class="secondary" id="new-transfer">Giao dịch mới</button></div>`;
 $('review').dataset.transaction=tx.id;
 location.hash='#kiem-tra/hoan-tat/'+tx.id;
 $('new-transfer').onclick=()=>{$('clear').click();location.replace('#kiem-tra');};void loadFollowUps();
 if(!risky)return;input('confirm').onchange=()=>{$<HTMLButtonElement>('create-case').disabled=!input('confirm').checked;};$('create-case').onclick=()=>{try{const draft=draftReviewCase(tx,input('confirm').checked,cases) as {caseId:string};$('review').innerHTML=`<div class="review-box"><div class="eyebrow">BẢN NHÁP TRA SOÁT</div><h4>Đã tiếp nhận mô phỏng</h4><p>Mã hồ sơ: <code>${draft.caseId}</code></p><p>Phía nhận: Chờ đối chiếu mô phỏng.</p><p class="small-print">Chưa gửi đến ngân hàng. Tổ chức phía nhận quyết định việc liên hệ người nhận. Lập hồ sơ không bảo đảm thu hồi tiền.</p></div>`;}catch{toast('Cần hoàn tất giao dịch và xác nhận nghi ngờ.');}};}
$('clear').addEventListener('click',()=>setTimeout(updateSituationSummary,0));
$('clear').onclick=()=>{if(busy)return;void markOutcome('stopped');checkId=null;conversation.clear();resolved={};socialHit=null;$('social-check').innerHTML='';linkChecks=[];$('link-check').innerHTML='';$('situation-other-box').hidden=true;for(const k of ['purpose','channel','situation']){$(k+'-other-box').hidden=true;$(k+'-other-interp').hidden=true;$(k+'-other-status').textContent='';}resetSession();input('qr-image').value='';$('qr-scan-note').textContent='';$<HTMLFormElement>('transfer-form').reset();bankValue.value='';bankClose();removeImage();content.value='';source='Từ văn bản bạn nhập';confidence=100;cases.clear();$('ocr-status').hidden=true;invalidate();showResultView(false);recipientName=null;precheck=null;precheckKey='';renderRecipientCard();goStep(1);toast('Đã xóa ảnh, nội dung và hồ sơ khỏi phiên.');};
// ---- Theo dõi thao tác: dán số tài khoản, sửa số tiền, rời trang rồi quay lại.
input('account').addEventListener('paste',()=>{session.pastedAccount=true;});
// Sửa người nhận hoặc số tiền ở bước 1 thì kiểm tra lại biên lai đã tải.
for(const id of ['account','amount','bank'])input(id).addEventListener('input',()=>{if(images.length)renderReceipts();});input('bank').addEventListener('change',()=>{if(images.length)renderReceipts();});
input('amount').addEventListener('change',()=>{const v=input('amount').value;if(lastAmount&&v!==lastAmount)session.amountEdits++;lastAmount=v;});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||document.body.dataset.view!=='app'||!input('account').value)return;const now=Date.now();switchTimes.push(now);session.appSwitches=switchTimes.filter(x=>now-x<5*60000).length;});
input('qr-image').onchange=async()=>{const f=input('qr-image').files?.[0];if(!f)return;const found=await decodeQr(f);input('qr-image').value='';
 if(!found){$('qr-scan-note').textContent='Không tìm thấy mã VietQR trong ảnh. Hãy chọn ảnh rõ hơn hoặc nhập tay.';return;}
 qr=found;session.qrFromImage=true;if(banks.some(b=>b.code===found.bankCode))setBank(found.bankCode);input('account').value=found.account;if(found.amount){setAmount(found.amount);lastAmount=String(found.amount);}
 fieldError('account-error',input('account'),'');renderQr();invalidate();$('qr-scan-note').textContent=`Đã đọc mã QR: ${found.bankCode} · ${found.account}${found.amount?' · '+money(found.amount):''}. Kiểm tra tên người nhận ở bước tiếp theo.`;};
// ===== Lịch sử kiểm tra · Hỏi lại sau khi chuyển · Người nhận tin cậy · Gửi cho người thân =====
const levelName:Record<string,string>={none:'Mức 1 · Bình thường',info:'Mức 2 · Cần để ý',verify:'Mức 3 · Nên kiểm tra lại',pause:'Mức 4 · Cảnh báo'};
const outcomeName:Record<string,string>={pending:'Chưa quyết định',transferred:'Đã chuyển',partial:'Đã cọc một phần',stopped:'Đã bỏ, không chuyển'};
const postJson=(url:string,body:unknown)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const fmtTime=(iso:string)=>new Date(iso).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
async function recordCheck(r:Result){const t=transfer();if(!/^\d{6,19}$/.test(t.account)||!t.bank)return;
 try{const res=await postJson('/api/me/checks',{id:checkId,bank:t.bank,account:t.account,amount:Math.max(0,Math.round(t.amount)),intervention:r.intervention,reasons:[...new Set(r.signals.filter(s=>!SAFE_CODES.includes(s.code)).map(s=>s.title.slice(0,120)))].slice(0,20)});if(res.ok)checkId=(await res.json()).id;}catch{}}
async function markOutcome(outcome:string){if(!checkId)return;try{await postJson('/api/me/checks/outcome',{id:checkId,outcome});}catch{}}
function shareText(){if(!current)return '';const t=transfer();const lv=interventionText[current.intervention];const reasons=current.signals.filter(s=>!SAFE_CODES.includes(s.code)).map(s=>'- '+s.title).join('\n');
 return `[Nhờ xem giúp] ${lv.title}\nTôi định chuyển ${money(t.amount)} tới ${t.bank} · ******${t.account.slice(-4)}.${reasons?'\nLý do:\n'+reasons:''}\n${lv.lead}\n(Kết quả từ ứng dụng Kiểm tra chuyển tiền, bản mô phỏng)`;}
// Chỉ cho đánh dấu tin cậy khi không có cảnh báo, để người đang bị dẫn dắt không tắt được cảnh báo.
function extraActions(lv:string){const canTrust=(lv==='none'||lv==='info')&&!trustedNow&&!!recipientName?.name;
 return `<div class="extra-actions"><button type="button" class="secondary" id="share-family">Gửi cho người thân xem giúp</button>${canTrust?'<button type="button" class="text-button" id="trust-open">Đánh dấu người nhận tin cậy</button>':''}${trustedNow?'<p class="small-print trusted-note">Người nhận này nằm trong danh sách tin cậy của bạn.</p>':''}<div id="trust-area"></div></div>`;}
function bindExtraActions(){
 $('share-family')?.addEventListener('click',async()=>{const text=shareText();
  if(navigator.share){try{await navigator.share({title:'Nhờ xem giúp giao dịch',text});return;}catch(e){if((e as Error).name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(text);toast('Đã sao chép nội dung. Mở Zalo và dán vào cuộc trò chuyện với người thân.');}catch{toast('Không sao chép được. Hãy chụp màn hình gửi người thân.');}});
 $('trust-open')?.addEventListener('click',()=>{$('trust-open').hidden=true;$('trust-area').innerHTML=`<div class="trust-box"><label for="trust-label">Người nhận này là</label><select id="trust-label"><option>Người nhà</option><option>Bạn bè</option><option>Chủ nhà, phí nhà</option><option>Cửa hàng quen</option><option>Học phí, trường học</option><option>Khác</option></select><button type="button" class="primary" id="trust-save">Lưu vào danh sách tin cậy</button><p class="small-print">Lần sau chuyển cho người này sẽ không bị tính là người nhận mới. Tài khoản bị cảnh báo vẫn bị tạm dừng.</p></div>`;
  $('trust-save').onclick=async()=>{const t=transfer();const r=await postJson('/api/me/trusted',{bank:t.bank,account:t.account,label:$<HTMLSelectElement>('trust-label').value}).catch(()=>null);if(r?.ok){trustedNow=true;precheckKey='';void runPrecheck();$('trust-area').innerHTML='<p class="small-print trusted-note">Đã thêm vào danh sách tin cậy.</p>';}else toast('Chưa lưu được. Thử lại.');};});}
// Hỏi lại sau khi chuyển
async function loadFollowUps(){const box=$('followups');try{const r=await fetch('/api/me/checks');if(!r.ok){box.innerHTML='';return;}const d=await r.json();
 box.innerHTML=d.followUps.slice(0,2).map((c:{id:string;time:string;bank:string;account:string;outcomeAmount?:number;amount:number})=>`<div class="followup" data-id="${c.id}"><p class="fu-q"><b>Giao dịch này có vấn đề không?</b> Bạn đã chuyển ${money(c.outcomeAmount||c.amount)} tới ${escape(c.bank)} ${escape(c.account)} lúc ${fmtTime(c.time)}, sau khi được cảnh báo.</p><div class="fu-actions"><button type="button" class="secondary" data-a="ok">Không, bình thường</button><button type="button" class="secondary fu-bad" data-a="problem">Có, tôi nghi bị lừa</button><button type="button" class="text-button" data-a="unsure">Chưa rõ</button></div></div>`).join('');
 box.querySelectorAll<HTMLButtonElement>('.followup button').forEach(b=>b.onclick=async()=>{const card=b.closest<HTMLElement>('.followup')!;const a=b.dataset.a!;await postJson('/api/me/checks/feedback',{id:card.dataset.id,answer:a}).catch(()=>null);
  card.innerHTML=a==='problem'?'<p class="fu-q"><b>Cảm ơn bạn đã cho biết.</b> Hãy gọi ngay tổng đài ngân hàng để yêu cầu tra soát và trình báo công an. <a href="#trang/da-bi-lua">Xem các bước cần làm</a></p>':'<p class="fu-q">Cảm ơn bạn. Phản hồi giúp ứng dụng cảnh báo chính xác hơn.</p>';});}catch{box.innerHTML='';}}
// Trang lịch sử
async function openHistory(){document.body.classList.add('history-open');$('history-panel').hidden=false;window.scrollTo({top:0,behavior:'instant'});const body=$('history-body');body.innerHTML='<p class="small-print">Đang tải…</p>';
 try{const r=await fetch('/api/me/checks');if(!r.ok)throw Error();const d=await r.json();const s=d.stats;
  const rate=s.warned?Math.round(100*(s.stopped+s.partial)/s.warned):null;
  body.innerHTML=`<div class="hist-stats"><div><b>${s.total}</b><span>lần kiểm tra</span></div><div><b>${s.warned}</b><span>lần được cảnh báo (mức 3–4)</span></div><div><b>${rate===null?'–':rate+'%'}</b><span>bỏ giao dịch hoặc chỉ cọc sau cảnh báo</span></div></div>
  ${d.checks.length?`<ul class="hist-list">${d.checks.map((c:{time:string;bank:string;account:string;amount:number;intervention:string;reasons:string[];outcome:string;outcomeAmount?:number;followUp:string|null})=>`<li class="lv-${c.intervention}"><div class="hl-top"><span class="hl-level">${levelName[c.intervention]}</span><span class="hl-time">${fmtTime(c.time)}</span></div><p class="hl-main">${money(c.amount)} · ${escape(c.bank)} ${escape(c.account)}</p>${c.reasons.length?`<p class="hl-reasons">${c.reasons.slice(0,3).map(escape).join(' · ')}</p>`:''}<p class="hl-outcome">${outcomeName[c.outcome]}${c.outcome==='partial'&&c.outcomeAmount?' ('+money(c.outcomeAmount)+')':''}${c.followUp?' · Phản hồi sau: '+({ok:'bình thường',problem:'nghi bị lừa',unsure:'chưa rõ'} as Record<string,string>)[c.followUp]:''}</p></li>`).join('')}</ul>`:'<p class="small-print">Chưa có lần kiểm tra nào.</p>'}
  <h4 class="hist-sub">Người nhận tin cậy</h4>${d.trusted.length?`<ul class="trust-list">${d.trusted.map((t:{bank:string;account:string;key:string;label:string})=>`<li><span><b>${escape(t.label)}</b> · ${escape(t.bank)} ${escape(t.account)}</span><button type="button" class="text-button" data-key="${escape(t.key)}">Xóa</button></li>`).join('')}</ul>`:'<p class="small-print">Chưa có. Đánh dấu ở màn kết quả sau khi kiểm tra một người nhận.</p>'}`;
  body.querySelectorAll<HTMLButtonElement>('.trust-list button').forEach(b=>b.onclick=async()=>{await postJson('/api/me/trusted/remove',{key:b.dataset.key}).catch(()=>null);void openHistory();});
 }catch{body.innerHTML='<p class="small-print">Chưa tải được lịch sử. Thử lại sau.</p>';}}
function closeHistory(){document.body.classList.remove('history-open');$('history-panel').hidden=true;}
$('open-history').onclick=()=>{void openHistory();};$('close-history').onclick=closeHistory;
document.addEventListener('me-changed',()=>{if(getMe())void loadFollowUps();else{$('followups').innerHTML='';closeHistory();}});
// ---- Báo cáo lừa đảo: người dùng chọn mục muốn báo cáo, gửi về server demo.
function openReport(){const t=transfer();const phone=input('phone').value.trim();const doms=extractDomains(content.value).map(d=>d.replace(/#apk$/,''));
 const items:{kind:string;value:string;bank?:string;label:string}[]=[];if(/^\d{6,24}$/.test(t.account)&&t.bank&&t.bank!=='Ngân hàng khác')items.push({kind:'account',value:t.account,bank:t.bank,label:`Tài khoản ${t.bank} · ******${t.account.slice(-4)}`});if(/^\+?[\d .-]{8,16}$/.test(phone))items.push({kind:'phone',value:phone,label:'Số điện thoại '+phone});{const sl=checkSocialLink(input('social').value.trim());if(sl.key)items.push({kind:'social',value:sl.key,label:'Trang '+sl.platform+' '+sl.handle});}for(const d of doms.slice(0,3))items.push({kind:'domain',value:d,label:'Đường link '+d});
 if(!items.length){toast('Chưa có tài khoản, số điện thoại hoặc đường link để báo cáo.');return;}$('report-open').hidden=true;
 $('report-area').innerHTML=`<form class="report-box" id="report-form"><b>Báo cáo để cảnh báo người khác</b><fieldset class="checks"><legend>Chọn mục muốn báo cáo</legend>${items.map((it,i)=>`<label><input type="checkbox" name="item" value="${i}" checked> ${escape(it.label)}</label>`).join('')}</fieldset><label for="report-reason">Lý do</label><select id="report-reason" required><option value="">Chọn lý do</option><option>Mạo danh cơ quan chức năng</option><option>Mạo danh ngân hàng, ví</option><option>Mạo danh người thân</option><option>Lừa đảo mua bán, đặt cọc</option><option>Việc nhẹ lương cao, làm nhiệm vụ</option><option>Đầu tư, tiền ảo</option><option>Cho vay, phí giải ngân</option><option>Khác</option></select><label class="confirmation"><input type="checkbox" id="report-ok" required> Tôi báo cáo trung thực. Không kèm tên, số căn cước hay thông tin của tôi.</label><button class="secondary" type="submit">Gửi báo cáo</button><p class="small-print">Bản demo lưu báo cáo trên máy chủ của ứng dụng, chưa gửi cơ quan chức năng. Nếu đã mất tiền: gọi ngay hotline ngân hàng để yêu cầu tra soát và trình báo công an nơi gần nhất.</p></form>`;
 $('report-form').onsubmit=async e=>{e.preventDefault();const picked=Array.from(document.querySelectorAll<HTMLInputElement>('#report-form input[name=item]:checked')).map(c=>items[Number(c.value)]);if(!picked.length){toast('Chọn ít nhất một mục.');return;}
  try{const r=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reason:$<HTMLSelectElement>('report-reason').value,items:picked.map(({kind,value,bank})=>({kind,value,bank}))})});const d=await r.json();if(!r.ok)throw Error(d.error);
   $('report-area').innerHTML=`<div class="report-box"><b>Đã ghi nhận báo cáo</b><p>${d.added?`Đã thêm ${d.added} báo cáo. Lần kiểm tra sau sẽ hiển thị số báo cáo mới.`:'Bạn đã báo cáo các mục này với cùng lý do trước đó.'}</p><p class="small-print">Báo cáo trong bản demo chưa được xác minh và chưa gửi cơ quan chức năng.</p></div>`;}catch(err){toast(err instanceof Error&&err.message?err.message:'Chưa gửi được báo cáo. Thử lại.');}};}
// PWA: đăng ký service worker ở bản build (không dùng khi chạy dev để không giữ mã cũ khi đang sửa). Xem public/sw.js.
if(import.meta.env.PROD&&'serviceWorker' in navigator)window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{});});
// ---- Demo cho giám khảo (#demo): nạp case dựng sẵn vào trang kiểm tra, hiện dải "Case demo". Không ảnh hưởng luồng chính.
async function runDemoCase(i:number){const c=demoCases[i];if(!c)return;
 if(!getMe()){try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier:'demo@kiemtra.vn',password:'Demo@2026'})});const d=await r.json();if(!r.ok)throw Error(d.error);setMe(d.user);}catch(e){toast(e instanceof Error&&e.message?e.message:'Chưa đăng nhập được tài khoản dùng thử.');return;}}
 location.hash='#kiem-tra';
 requestAnimationFrame(()=>{$<HTMLSelectElement>('scenario').value=String(c.scenario);loadScenario();$('demo-banner-title').textContent=`${i+1}. ${c.title}`;$('demo-banner').hidden=false;});}
document.querySelectorAll<HTMLButtonElement>('.dm-run').forEach(b=>b.onclick=()=>void runDemoCase(Number(b.dataset.case)));
document.querySelectorAll<HTMLButtonElement>('.dm-copy').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy!);toast('Đã sao chép '+b.dataset.copy);}catch{toast('Chưa sao chép được, hãy chọn và sao chép thủ công.');}});
$('demo-exit').onclick=()=>{$('demo-banner').hidden=true;$('clear').click();location.hash='#demo';};
$('clear').addEventListener('click',()=>{$('demo-banner').hidden=true;});
initLanding();initGuide();
