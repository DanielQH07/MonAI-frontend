// Trang hỗ trợ và pháp lý, mở bằng #trang/<mã>. Nội dung mô tả đúng cách ứng dụng đang xử lý dữ liệu (xem server.mjs, src/main.ts).
import {site} from './site';
import {footerHtml} from './landing';
const op=()=>site.operator||'nhóm phát triển';
const contact=()=>site.contactEmail?`<a href="mailto:${site.contactEmail}">${site.contactEmail}</a>`:'đang cập nhật';

export const legalPages:Record<string,{title:string;group:string;body:()=>string}>={
'dieu-khoan':{group:'Pháp lý',title:'Điều khoản sử dụng',body:()=>`
<p class="lg-meta">Cập nhật: ${site.updated}</p>
<h2>1. Phạm vi</h2>
<p>${site.name} là công cụ hỗ trợ người dùng tự kiểm tra một yêu cầu chuyển tiền trước khi thực hiện. Website do ${op()} vận hành và đang ở giai đoạn thử nghiệm. Khi sử dụng website, bạn đồng ý với các điều khoản dưới đây.</p>
<h2>2. Bản chất của kết quả kiểm tra</h2>
<ul>
 <li>Kết quả là đánh giá rủi ro tự động dựa trên thông tin bạn cung cấp và dữ liệu mẫu của website. Kết quả không khẳng định một người hay một tài khoản là lừa đảo, và không bảo đảm một giao dịch là an toàn.</li>
 <li>Dữ liệu tài khoản, giao dịch, số điện thoại và tên miền trong website là dữ liệu giả lập phục vụ trình diễn. Website không kết nối hệ thống của ngân hàng, ví điện tử, NAPAS hay hệ thống SIMO của Ngân hàng Nhà nước.</li>
 <li>Website không thực hiện chuyển tiền. Mọi “giao dịch” và “hồ sơ tra soát” trong website là mô phỏng, không được gửi tới ngân hàng hay cơ quan nào.</li>
 <li>Quyết định chuyển tiền thuộc về bạn. Hãy xác minh qua kênh chính thức của ngân hàng hoặc tổ chức liên quan.</li>
</ul>
<h2>3. Trách nhiệm của người dùng</h2>
<ul>
 <li>Không nhập mã OTP, mật khẩu, mã PIN, thông tin đăng nhập ngân hàng hay số thẻ đầy đủ. Website không bao giờ yêu cầu các thông tin này.</li>
 <li>Chỉ cung cấp nội dung bạn có quyền chia sẻ. Hạn chế đưa thông tin cá nhân của người khác vào nội dung kiểm tra khi không cần thiết.</li>
 <li>Báo cáo lừa đảo phải trung thực. Không dùng chức năng báo cáo để bôi nhọ, quấy rối hoặc gây thiệt hại cho người khác. Báo cáo sai sự thật có thể vi phạm quy định về bảo vệ danh dự, uy tín của cá nhân, tổ chức.</li>
 <li>Không can thiệp, dò quét, khai thác lỗ hổng hoặc gửi yêu cầu tự động hàng loạt tới website. Website giới hạn số lần tra cứu để chống dò thông tin.</li>
</ul>
<h2>4. Báo cáo từ cộng đồng</h2>
<p>Báo cáo do người dùng gửi chưa được xác minh. Website chỉ hiển thị số lượng báo cáo kèm ghi chú “chưa được xác minh” và không tự kết luận lừa đảo chỉ từ báo cáo cộng đồng. Báo cáo trong website không phải là tố giác tội phạm gửi cơ quan công an.</p>
<h2>5. Giới hạn trách nhiệm</h2>
<p>Website được cung cấp ở dạng thử nghiệm. Trong phạm vi pháp luật cho phép, ${op()} không chịu trách nhiệm về thiệt hại phát sinh từ việc chuyển hoặc không chuyển tiền dựa trên kết quả kiểm tra, hoặc từ việc website tạm ngừng hoạt động.</p>
<h2>6. Luật áp dụng</h2>
<p>Điều khoản này được điều chỉnh bởi pháp luật Việt Nam, trong đó có Bộ luật Dân sự 2015, Luật Giao dịch điện tử 2023 và Luật Bảo vệ dữ liệu cá nhân 2025. Hành vi lừa đảo chiếm đoạt tài sản có thể bị xử lý hình sự theo Điều 174 Bộ luật Hình sự 2015 (sửa đổi, bổ sung 2017).</p>
<h2>7. Thay đổi điều khoản</h2>
<p>Điều khoản có thể được cập nhật. Ngày cập nhật ghi ở đầu trang. Liên hệ: ${contact()}.</p>`},

'bao-mat':{group:'Pháp lý',title:'Chính sách bảo vệ dữ liệu cá nhân',body:()=>`
<p class="lg-meta">Cập nhật: ${site.updated} · Căn cứ Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực từ 01/01/2026) và Nghị định 356/2025/NĐ-CP</p>
<h2>1. Bên kiểm soát và xử lý dữ liệu</h2>
<p>Bên quyết định mục đích và cách xử lý dữ liệu trên website này là ${op()}. Liên hệ về dữ liệu cá nhân: ${contact()}.</p>
<h2>2. Dữ liệu website xử lý</h2>
<table class="lg-table"><thead><tr><th>Dữ liệu</th><th>Mục đích</th><th>Nơi xử lý và thời gian lưu</th></tr></thead><tbody>
<tr><td>Họ tên, email hoặc số điện thoại, mật khẩu</td><td>Tạo và đăng nhập tài khoản ví mô phỏng</td><td>Lưu trên máy chủ đến khi bạn yêu cầu xóa tài khoản. Mật khẩu chỉ lưu dạng băm một chiều (scrypt), không ai xem được mật khẩu gốc</td></tr>
<tr><td>Số dư mô phỏng</td><td>Mô phỏng ví và kiểm tra số tiền chuyển</td><td>Lưu trên máy chủ cùng tài khoản; là con số giả lập, không phải tiền thật</td></tr>
<tr><td>Lịch sử kiểm tra: thời điểm, người nhận, số tiền, mức cảnh báo, lý do, việc bạn đã chuyển hay dừng lại, câu trả lời khi được hỏi lại</td><td>Cho bạn xem lại các lần kiểm tra; đo tỷ lệ dừng lại sau cảnh báo và kiểm chứng cảnh báo có đúng không</td><td>Lưu trên máy chủ cùng tài khoản (tối đa 200 lần gần nhất). Trang lịch sử chỉ hiện 4 số cuối tài khoản người nhận</td></tr>
<tr><td>Danh sách người nhận tin cậy (ngân hàng, số tài khoản, nhãn bạn đặt)</td><td>Không coi người nhận quen là người nhận mới, giảm cảnh báo thừa</td><td>Lưu trên máy chủ cùng tài khoản; xóa được bất cứ lúc nào trong trang Lịch sử</td></tr>
<tr><td>Cookie phiên đăng nhập (sid)</td><td>Giữ trạng thái đăng nhập</td><td>Lưu trên trình duyệt của bạn, hết hạn sau 7 ngày hoặc khi đăng xuất</td></tr>
<tr><td>Ngân hàng, số tài khoản người nhận, số tiền</td><td>Tra tên chủ tài khoản và trạng thái cảnh báo của tài khoản nhận (có hoặc không)</td><td>Gửi tới máy chủ của website để tra cứu, không lưu lại sau khi trả kết quả</td></tr>
<tr><td>Lịch sử chuyển tiền mô phỏng của bạn (thời gian, người nhận, số tiền)</td><td>So giao dịch đang thực hiện với thói quen của chính bạn để phát hiện giao dịch khác thường. Chỉ dùng khi bạn đồng ý lúc tạo tài khoản</td><td>Lưu trên máy chủ cùng tài khoản. Số tiền (không kèm danh tính) của những người đã đồng ý được gộp làm mức nền nhóm cho người dùng mới</td></tr>
<tr><td>Thao tác trong phiên: dán số tài khoản, quét mã QR từ ảnh, rời trang rồi quay lại, sửa số tiền, số lần thử</td><td>Nhận diện ngữ cảnh khởi tạo giao dịch thường gặp trong lừa đảo</td><td>Tính ngay trên trình duyệt, không gửi lên máy chủ, xóa khi làm lại hoặc sau khi chuyển</td></tr>
<tr><td>Nội dung tin nhắn, hóa đơn bạn dán vào</td><td>Tìm dấu hiệu lừa đảo, đối chiếu số tài khoản và số tiền</td><td>Xử lý trên trình duyệt của bạn; chỉ các tên miền trích ra được gửi lên máy chủ để tra cứu</td></tr>
<tr><td>Ảnh tải lên</td><td>Đọc mã QR; đọc chữ khi không có mã QR</td><td>Mã QR đọc ngay trên trình duyệt. Đọc chữ trong ảnh: ảnh được thu nhỏ rồi gửi tới mô hình AI trên Azure OpenAI của Microsoft (có thể xử lý ngoài Việt Nam) để đọc tên người nhắn và nội dung tin nhắn; website không lưu ảnh</td></tr>
<tr><td>Link trang mạng xã hội bạn dán vào</td><td>Kiểm tra link có phải trang chính thức, tra link trong danh sách trang đã bị báo cáo</td><td>Phân tích link ngay trên trình duyệt; chỉ gửi mã trang (ví dụ facebook:ten.trang) lên máy chủ để tra cứu, không lưu lại. Website không truy cập, không thu thập nội dung trang mạng xã hội của bất kỳ ai</td></tr>
<tr><td>Nội dung “Khác” bạn gõ hoặc nói (mục đích, kênh liên lạc, tình huống)</td><td>Xếp vào nhóm tình huống phù hợp để đánh giá</td><td>Văn bản và âm thanh được gửi tới dịch vụ Groq (mô hình whisper-large-v3 và mô hình ngôn ngữ) để xử lý khi được cấu hình; máy chủ của website không lưu lại</td></tr>
<tr><td>Số điện thoại, đường link bạn nhập</td><td>Tra danh sách bị báo cáo</td><td>Gửi tới máy chủ để tra cứu, không lưu lại</td></tr>
<tr><td>Câu trả lời về bối cảnh giao dịch</td><td>Nhận diện kịch bản lừa đảo</td><td>Xử lý trên trình duyệt, không gửi đi</td></tr>
<tr><td>Báo cáo lừa đảo (tài khoản, số điện thoại, tên miền, lý do)</td><td>Cảnh báo người dùng khác</td><td>Lưu trên máy chủ của website cho đến khi có yêu cầu xóa hoặc kết thúc thử nghiệm</td></tr>
<tr><td>Địa chỉ IP</td><td>Chống gửi trùng và giới hạn số lần tra cứu</td><td>Chỉ lưu dưới dạng mã băm một chiều, không lưu IP gốc</td></tr>
</tbody></table>
<p>Website chỉ dùng một cookie bắt buộc để giữ phiên đăng nhập, không dùng cookie quảng cáo hay theo dõi, và không bán hay chia sẻ dữ liệu cho bên thứ ba vì mục đích thương mại. Website không liên kết với tài khoản ngân hàng hay ví thật của bạn; không bao giờ nhập mật khẩu ngân hàng hoặc mã OTP vào website.</p>
<h2>3. Mô hình AI</h2>
<p>Khi được bật, mô hình AI chỉ nhận danh sách mã tín hiệu đã tối giản (ví dụ: “số tài khoản không khớp”), không nhận nội dung tin nhắn, ảnh, tên hay số tài khoản của bạn.</p>
<p>Kết quả kiểm tra là đề xuất mức cảnh báo. Website và mô hình AI không tự chặn giao dịch; người dùng luôn giữ quyền quyết định cuối cùng.</p>
<h2>4. Dữ liệu của người khác</h2>
<p>Thông tin người nhận tiền là dữ liệu cá nhân của người khác. Website chỉ hiển thị tên chủ tài khoản để bạn đối chiếu và cho biết tài khoản có nằm trong danh sách cảnh báo hay không. Website không hiển thị dòng tiền, số giao dịch hay đối tác của người nhận. Mọi lý do trong kết quả kiểm tra chỉ nêu dữ kiện về chính giao dịch của bạn. Trong bản thử nghiệm, toàn bộ dữ liệu tài khoản nhận là giả lập.</p>

<h2>5. Quyền của bạn</h2>
<p>Theo Luật Bảo vệ dữ liệu cá nhân, bạn có quyền được biết về việc xử lý dữ liệu, đồng ý hoặc rút lại sự đồng ý, xem và yêu cầu chỉnh sửa, yêu cầu xóa, hạn chế xử lý, phản đối xử lý dữ liệu của mình, khiếu nại, tố cáo và yêu cầu bồi thường theo quy định. Gửi yêu cầu tới ${contact()}, kể cả yêu cầu rút lại sự đồng ý dùng lịch sử chuyển tiền để phát hiện giao dịch khác thường; sau khi rút lại, kết quả kiểm tra không còn so với thói quen của bạn. Nút “Xóa và làm lại từ đầu” trong ứng dụng xóa ngay nội dung và ảnh khỏi phiên làm việc trên trình duyệt.</p>
<h2>6. Bảo mật</h2>
<p>Kho dữ liệu chỉ nằm ở máy chủ; trình duyệt chỉ nhận bản tóm tắt cần thiết. Chỉ người đã đăng nhập mới tra cứu được. Các yêu cầu được kiểm tra định dạng và giới hạn tần suất; đăng nhập sai nhiều lần sẽ bị tạm chặn. Khi phát hiện sự cố lộ lọt dữ liệu, ${op()} sẽ xử lý và thông báo theo quy định của pháp luật.</p>`},

'mien-tru':{group:'Pháp lý',title:'Tuyên bố miễn trừ và nguồn dữ liệu',body:()=>`
<p class="lg-meta">Cập nhật: ${site.updated}</p>
<h2>Không phải dịch vụ của ngân hàng hay cơ quan nhà nước</h2>
<p>${site.name} là sản phẩm thử nghiệm độc lập. Website không phải là ứng dụng của ngân hàng, ví điện tử, NAPAS, Ngân hàng Nhà nước hay Bộ Công an, và không đại diện cho các tổ chức này. Tên ngân hàng được dùng chỉ để người dùng chọn ngân hàng nhận tiền.</p>
<h2>Nguồn dữ liệu</h2>
<ul>
 <li>Danh sách 76 ngân hàng và ví: dữ liệu công khai của VietQR (api.vietqr.io), lấy ngày 28/11/2026.</li>
 <li>Số liệu cảnh báo của hệ thống SIMO trên trang giới thiệu: Ngân hàng Nhà nước, tính đến 28/09/2026, theo báo CafeF.</li>
 <li>Tài khoản, giao dịch, số điện thoại và tên miền bị báo cáo: dữ liệu giả lập do website tạo ra, không phải dữ liệu thật của bất kỳ ai.</li>
</ul>
<h2>Giới hạn của việc kiểm tra tự động</h2>
<p>Kẻ gian thay đổi kịch bản liên tục. Kết quả “Chưa thấy dấu hiệu rõ” không có nghĩa là giao dịch an toàn. Khi còn nghi ngờ, hãy dừng lại và xác minh qua kênh chính thức.</p>`},

'cau-hoi':{group:'Hỗ trợ',title:'Câu hỏi thường gặp',body:()=>`
<h2>Tài khoản trong website có phải tài khoản ngân hàng không?</h2><p>Không. Đây là tài khoản riêng của ứng dụng mô phỏng, số dư là con số giả lập để thử. Không nhập mật khẩu ngân hàng hay mã OTP vào website.</p>
<h2>Website có chuyển tiền giúp tôi không?</h2><p>Không. Website chỉ kiểm tra thông tin trước khi bạn tự chuyển tiền trong ứng dụng ngân hàng hoặc ví của mình.</p>
<h2>Các mức kết quả nghĩa là gì?</h2><p><b>Mức 1 · Chưa thấy dấu hiệu lừa đảo:</b> giao dịch giống những lần bạn vẫn chuyển; ứng dụng không bảo đảm giao dịch an toàn, bạn vẫn nên xem lại tên người nhận. <b>Mức 2 · Có một điểm cần để ý:</b> có một điều khác với mọi khi, ví dụ người nhận mới; khác thường không có nghĩa là lừa đảo. <b>Mức 3 · Nên kiểm tra lại trước khi chuyển:</b> có từ hai điểm khác thường; bạn có thể kiểm tra lại, chỉ cọc một phần hoặc tiếp tục. <b>Mức 4 · Có dấu hiệu lừa đảo:</b> tài khoản, số điện thoại hoặc đường link nằm trong danh sách cảnh báo, hoặc bạn cho biết đang bị yêu cầu đọc OTP, cài ứng dụng, chuyển tiền theo yêu cầu của “cơ quan chức năng”. Website không tự chặn giao dịch; quyết định cuối cùng là của bạn.</p>
<h2>Vì sao kết quả không ghi rõ ngưỡng?</h2><p>Để kẻ gian không dò được cách lách. Kết quả chỉ nêu dữ kiện về giao dịch của bạn, ví dụ “Bạn chưa từng chuyển cho người nhận này”.</p>
<h2>Vì sao báo “Không tìm thấy số tài khoản”?</h2><p>Số tài khoản không tồn tại ở ngân hàng bạn chọn, thường do gõ sai số hoặc chọn nhầm ngân hàng. Bản thử nghiệm chỉ có dữ liệu mẫu, nên chỉ chuyển được tới các tài khoản trong dữ liệu mẫu.</p>
<h2>Ảnh tôi tải lên có bị lưu lại không?</h2><p>Mã QR được đọc ngay trên máy bạn. Khi cần đọc chữ, ảnh được gửi tới máy chủ đọc chữ của website, xử lý xong không lưu. Xem chi tiết trong <a href="#trang/bao-mat">Chính sách bảo vệ dữ liệu cá nhân</a>.</p>
<h2>Website có hỏi OTP hay mật khẩu không?</h2><p>Không bao giờ. Bất kỳ trang nào giống website này mà hỏi OTP, mật khẩu hay thông tin đăng nhập đều là giả mạo.</p>
<h2>Báo cáo lừa đảo trong website có được gửi tới công an không?</h2><p>Không. Báo cáo chỉ dùng để cảnh báo người dùng khác trong website. Để tố giác chính thức, xem <a href="#trang/da-bi-lua">Nếu đã chuyển tiền cho kẻ lừa đảo</a>.</p>`},

'da-bi-lua':{group:'Hỗ trợ',title:'Nếu đã chuyển tiền cho kẻ lừa đảo',body:()=>`
<p class="lg-lead">Hành động càng sớm, khả năng ngăn dòng tiền càng cao. Làm theo thứ tự dưới đây.</p>
<ol class="lg-steps">
 <li><b>Gọi ngay tổng đài của ngân hàng hoặc ví bạn đã dùng để chuyển tiền.</b> Dùng số in trên thẻ hoặc trong ứng dụng chính thức, không dùng số người lạ gửi. Đề nghị tạm khóa giao dịch và tra soát khoản chuyển; cung cấp thời gian, số tiền, tài khoản nhận.</li>
 <li><b>Ngắt liên lạc với kẻ gian.</b> Không chuyển thêm tiền để “lấy lại tiền”, không làm theo người tự xưng có thể giúp thu hồi tiền.</li>
 <li><b>Nếu đã cài ứng dụng lạ hoặc đọc OTP:</b> gỡ ứng dụng, tắt chia sẻ màn hình, đổi mật khẩu ngân hàng và email, khóa tạm tài khoản qua tổng đài ngân hàng.</li>
 <li><b>Lưu bằng chứng:</b> ảnh chụp tin nhắn, cuộc gọi, biên lai chuyển tiền, đường link, số điện thoại, số tài khoản nhận.</li>
 <li><b>Trình báo công an:</b> đến cơ quan công an nơi gần nhất, gọi 113, hoặc dùng chức năng tố giác tội phạm trên ứng dụng VNeID (có thể theo dõi tiến độ xử lý ngay trên ứng dụng). Chỉ dùng ứng dụng VNeID tải từ kho ứng dụng chính thức; cảnh giác với trang web giả mạo VNeID.</li>
</ol>
<p class="lg-note">Ngân hàng xử lý tra soát theo quy định và quy trình của từng ngân hàng; việc thu hồi tiền không được bảo đảm. Website không thể khóa tài khoản hay thu hồi tiền thay bạn.</p>`},
};

export function legalShell(){return `<div class="lg" id="legal" hidden>
<div class="lg-top"><a class="lg-back" href="#">Về trang chủ</a><a class="lp-btn lp-btn-primary lg-cta" href="#kiem-tra">Kiểm tra ngay</a></div>
<article class="lg-body" id="legal-body" tabindex="-1"></article>${footerHtml()}</div>`;}

export function renderLegal(key:string){const p=legalPages[key];const el=document.getElementById('legal-body')!;
 if(!p){el.innerHTML='<h1>Không tìm thấy trang</h1><p><a href="#">Về trang chủ</a></p>';return 'Không tìm thấy trang';}
 el.innerHTML=`<p class="lg-group">${p.group}</p><h1>${p.title}</h1>${p.body()}`;return p.title;}
