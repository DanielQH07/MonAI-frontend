// Tín hiệu từ bối cảnh giao dịch: câu hỏi nhanh, số điện thoại, đường link, mã QR.
// Module thuần (không gọi mạng, không đọc kho dữ liệu) để chạy được cả ở trình duyệt và trong test.
import type {Signal,Transfer} from './engine';
import { banks } from './banks';
import type {SenderFeatures,SessionContext} from './pause';

export type Purpose=''|'shopping'|'secondhand'|'deposit'|'ticket'|'bill'|'utility'|'rent'|'salary'|'family'|'medical'|'online_friend'|'invest'|'loan'|'unlock'|'task'|'job_fee'|'reward'|'parcel'|'authority'|'mistaken'|'charity'|'other';
export type Channel=''|'inperson'|'saved_contact'|'social'|'stranger'|'sms'|'group'|'marketplace'|'web'|'dating'|'other';
export type Situation='onCall'|'remote'|'secret'|'neverMet'|'urgent'|'threatened'|'accountChanged'|'nameMismatch'|'newContact'|'profit'|'clickedLink'|'paidBefore'|'other';
export interface Answers {purpose:Purpose;channel:Channel;onCall:boolean;remote:boolean;secret:boolean;neverMet:boolean;urgent?:boolean;threatened?:boolean;accountChanged?:boolean;nameMismatch?:boolean;newContact?:boolean;profit?:boolean;clickedLink?:boolean;paidBefore?:boolean;purposeOther?:string;channelOther?:string;situationOther?:string}
export const emptyAnswers:Answers={purpose:'',channel:'',onCall:false,remote:false,secret:false,neverMet:false};
/** Các tình huống người dùng có thể đánh dấu ("Điều nào đang xảy ra với bạn?"). */
export const situationGroups:[string,[Situation,string][]][]=[
 ['Cách họ liên lạc',[['onCall','Có người đang gọi điện, gọi video hướng dẫn tôi chuyển khoản này'],['newContact','Người thân, bạn bè liên lạc bằng số điện thoại hoặc tài khoản mạng xã hội mới'],['neverMet','Tôi chưa từng gặp hay giao dịch với người nhận']]],
 ['Họ yêu cầu gì',[['remote','Có người bảo tôi cài ứng dụng, chia sẻ màn hình hoặc đọc mã OTP'],['clickedLink','Tôi được gửi link hoặc mã QR lạ để bấm vào, đăng nhập'],['paidBefore','Tôi đã chuyển một khoản trước đó và giờ bị đòi thêm tiền']]],
 ['Áp lực và lời hứa',[['urgent','Bị hối thúc, đặt hạn chót, dọa khóa tài khoản hoặc phạt tiền'],['threatened','Bị nói là liên quan vụ án, nợ xấu hoặc vi phạm pháp luật'],['secret','Có người dặn tôi giữ bí mật, đừng hỏi ngân hàng hay người thân'],['profit','Được hứa lợi nhuận cao, hoa hồng, quà tặng hoặc hoàn tiền']]],
 ['Thông tin người nhận',[['accountChanged','Người nhận vừa đổi số tài khoản hoặc đổi người nhận tiền'],['nameMismatch','Tên chủ tài khoản khác với người tôi định chuyển']]],
 ['',[['other','Tình huống khác (tự nhập)']]],
];
export const situations:[Situation,string][]=situationGroups.flatMap(([,o])=>o);
/** Lựa chọn mục đích, chia nhóm theo tình huống thực tế. Nhóm rỗng = không thuộc nhóm. */
export const purposeGroups:[string,[Purpose,string][]][]=[
 ['',[['','Chưa chọn']]],
 ['Mua bán',[['shopping','Mua hàng online, shop trên mạng'],['secondhand','Mua đồ cũ, thanh lý trên chợ, hội nhóm'],['deposit','Đặt cọc: thuê nhà, phòng, xe, dịch vụ'],['ticket','Vé máy bay, tour, khách sạn, homestay']]],
 ['Chi tiêu quen thuộc',[['bill','Học phí, trả nợ, khoản đã thỏa thuận'],['utility','Tiền điện, nước, internet, điện thoại'],['rent','Tiền nhà, phí chung cư hằng tháng'],['salary','Trả lương, tiền công cho người làm']]],
 ['Người thân, bạn bè',[['family','Người thân, bạn bè nhờ chuyển gấp'],['medical','Báo tin người thân cấp cứu, tai nạn, nằm viện'],['online_friend','Người quen qua mạng nhờ giúp tiền']]],
 ['Tài chính',[['invest','Đầu tư: tiền ảo, chứng khoán, sàn ngoại hối'],['loan','Vay tiền: phí hồ sơ, phí giải ngân, bảo hiểm khoản vay'],['unlock','Phí mở khóa, xác minh, nâng hạn mức tài khoản']]],
 ['Việc làm, quà tặng',[['task','Làm nhiệm vụ, việc online, chốt đơn ảo'],['job_fee','Phí đặt cọc xin việc, đồng phục, khóa học'],['reward','Nhận thưởng, hoàn tiền, trúng giải'],['parcel','Nhận quà, bưu kiện từ nước ngoài, phí hải quan']]],
 ['Yêu cầu khác',[['authority','Công an, tòa án, cơ quan thuế yêu cầu'],['mistaken','Trả lại tiền người khác “chuyển nhầm”'],['charity','Quyên góp từ thiện'],['other','Khác (tự nhập)']]],
];
export const purposes:[Purpose,string][]=purposeGroups.flatMap(([,o])=>o);
export const channelGroups:[string,[Channel,string][]][]=[
 ['',[['','Chưa chọn']]],
 ['Người quen',[['inperson','Gặp trực tiếp, quen biết từ trước'],['saved_contact','Gọi hoặc nhắn từ số điện thoại đã lưu']]],
 ['Trên mạng',[['social','Zalo, Facebook, TikTok, Instagram'],['group','Nhóm chat, hội nhóm đầu tư, việc làm'],['marketplace','Sàn thương mại điện tử (Shopee, Lazada, Tiki)'],['dating','Ứng dụng hẹn hò, kết bạn'],['web','Quảng cáo, trang web hoặc ứng dụng lạ']]],
 ['Người lạ liên hệ',[['stranger','Cuộc gọi từ số lạ'],['sms','Tin nhắn SMS hoặc email mang tên ngân hàng, tổ chức']]],
 ['',[['other','Khác (tự nhập)']]],
];
export const channels:[Channel,string][]=channelGroups.flatMap(([,o])=>o);
const ONLINE:Channel[]=['social','stranger','group','sms','web','dating'];

export interface PhoneHit {phone:string;reports:number;userReports?:number;category:string}
/** Kết quả /api/link-check: trang đích sau chuyển hướng, tuổi tên miền, Google Safe Browsing. */
export interface LinkCheck {url:string;final:string;finalHost:string;hops:number;reachable:boolean;blocked?:boolean;age:{registered:string;days:number}|null;safeBrowsing:{enabled:boolean;error?:boolean;threats:string[]}}
export interface DomainHit {domain:string;reports:number;userReports?:number;category:string}
export interface QrInfo {bin:string;bankCode:string;account:string;amount?:number;note?:string;name?:string;crcValid:boolean}
export interface SocialHit {key:string;reports:number;userReports?:number;category:string}
export interface Context {trusted?:boolean;socialLink?:string;socialHit?:SocialHit|null;answers:Answers;sender?:SenderFeatures|null;session?:SessionContext|null;phone?:string;phoneHit?:PhoneHit|null;linkText?:string;domainHits?:DomainHit[];linkChecks?:LinkCheck[];qr?:QrInfo|null;chatName?:ChatName|null;pinned?:boolean}
/** Tên người nhắn đọc từ ảnh chụp đoạn chat, đã so với tên chủ tài khoản nhận tiền (src/name-match.ts). */
export interface ChatName {display:string;holder:string;verdict:'match'|'partial'|'mismatch'|'unknown';asksMoney:boolean}

/** Mã tín hiệu đủ mạnh để kết luận "Có dấu hiệu lừa đảo" (khi đứng riêng). */
// Mức can thiệp do src/pause.ts quyết định (decide), không còn danh sách tín hiệu mạnh riêng ở đây.

// ---------- Đường link ----------
const official:Record<string,string[]>={vietcombank:['vietcombank.com.vn'],bidv:['bidv.com.vn'],vietinbank:['vietinbank.vn'],agribank:['agribank.com.vn'],mbbank:['mbbank.com.vn'],techcombank:['techcombank.com','techcombank.com.vn'],vpbank:['vpbank.com.vn'],tpbank:['tpb.vn','tpbank.vn'],sacombank:['sacombank.com.vn'],momo:['momo.vn'],zalopay:['zalopay.vn'],shopee:['shopee.vn'],lazada:['lazada.vn'],tiki:['tiki.vn'],bocongan:['bocongan.gov.vn'],dichvucong:['dichvucong.gov.vn'],vneid:['vneid.gov.vn'],evn:['evn.com.vn'],vnpost:['vnpost.vn'],facebook:['facebook.com','fb.com','fb.me','facebook.net','fbcdn.net'],instagram:['instagram.com'],messenger:['messenger.com','m.me'],zalo:['zalo.me','zalo.vn','zaloapp.com'],tiktok:['tiktok.com']};
// Dịch vụ dựng trang miễn phí: ai cũng tạo được trang con, hay bị dùng cho trang đăng nhập giả.
const freeHosts=['netlify.app','vercel.app','web.app','firebaseapp.com','github.io','pages.dev','glitch.me','weebly.com','wixsite.com','sites.google.com','blogspot.com','ngrok-free.app','ngrok.io','replit.app','onrender.com','framer.website','webflow.io','000webhostapp.com'];
const shorteners=['bit.ly','tinyurl.com','t.ly','cutt.ly','rb.gy','shorturl.at','s.id','is.gd','tiny.cc','goo.su','t.co'];
const riskyTlds=['xyz','top','click','online','site','vip','icu','shop','live','buzz','cyou','cfd','sbs','monster','rest','pw','tk','ml','ga','cf','gq'];
export interface LinkFinding {domain:string;issues:string[]}
/** Lấy tên miền từ văn bản: có http(s):// hoặc dạng ten.mien. Bỏ qua số tiền như 2.000.000. */
export function extractDomains(text:string):string[]{
 const out=new Set<string>();const re=/(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}|\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?(\/[^\s"'<>]*)?/gi;
 for(const m of text.matchAll(re)){const host=m[1].toLowerCase().replace(/^www\./,'');const isUrl=/^https?:\/\//i.test(m[0]);const tld=host.split('.').pop()!;
  if(/^\d/.test(tld)&&!isUrl)continue;if(!isUrl&&!/[a-z]/.test(host.split('.').slice(0,-1).join('')))continue;
  if(/@/.test(text.slice(Math.max(0,m.index!-1),m.index!)))continue;out.add(host+(m[2]&&/\.apk(\?|$)/i.test(m[2])?'#apk':''));}
 return [...out];
}
export function checkDomain(raw:string):LinkFinding{
 const apk=raw.endsWith('#apk');const domain=raw.replace(/#apk$/,'');const issues:string[]=[];const labels=domain.split('.');const tld=labels.at(-1)!;
 if(/^\d{1,3}(\.\d{1,3}){3}$/.test(domain))issues.push('Đường link dùng địa chỉ IP thay vì tên miền.');
 if(domain.includes('xn--'))issues.push('Tên miền chứa ký tự quốc tế dễ nhìn nhầm với tên miền thật.');
 if(shorteners.includes(domain))issues.push('Link rút gọn che giấu trang đích thật.');
 if(riskyTlds.includes(tld))issues.push(`Đuôi .${tld} thường bị dùng cho trang lừa đảo vì rẻ và dễ đăng ký.`);
 if(apk)issues.push('Link tải tệp cài đặt .apk ngoài kho ứng dụng chính thức, có thể là mã độc chiếm quyền điện thoại.');
 const flat=domain.replace(/[^a-z0-9]/g,'');
 for(const [brand,domains] of Object.entries(official))if(flat.includes(brand)&&!domains.some(d=>domain===d||domain.endsWith('.'+d))){issues.push(`Có chữ “${brand}” nhưng không phải tên miền chính thức (${domains[0]}).`);break;}
 // Kịch bản hack nick Facebook: "Meta Support", "kháng nghị trang", "xác minh tích xanh"… trên tên miền không phải của Meta.
 if(!issues.some(i=>i.includes('chính thức'))&&/meta|fb|face|page|fanpage/.test(flat)&&/support|business|appeal|verify|verif|xacminh|khangnghi|hotro|help|policy|violation|recovery|bluebadge|tichxanh|copyright/.test(flat)&&!/(^|\.)(meta\.com|facebook\.com)$/.test(domain))issues.push('Giống trang hỗ trợ Facebook/Meta (kháng nghị, xác minh, vi phạm bản quyền) nhưng không phải tên miền của Meta. Đây là kiểu lừa lấy mật khẩu để chiếm nick, chiếm fanpage.');
 if(freeHosts.some(h=>domain.endsWith('.'+h)))issues.push('Trang dựng trên dịch vụ tạo web miễn phí, ai cũng tạo được. Ngân hàng, Facebook, Zalo không đặt trang đăng nhập ở đây.');
 if(/gov|congan|chinhphu/.test(flat)&&!domain.endsWith('.gov.vn'))issues.push('Giống trang cơ quan nhà nước nhưng không có đuôi .gov.vn.');
 return {domain:domain+(apk?' (tệp .apk)':''),issues};
}

// ---------- VietQR (chuẩn EMVCo của NAPAS) ----------
function tlv(s:string){const out:Record<string,string>={};let i=0;while(i+4<=s.length){const id=s.slice(i,i+2),len=Number(s.slice(i+2,i+4));if(!Number.isInteger(len)||i+4+len>s.length)break;out[id]=s.slice(i+4,i+4+len);i+=4+len;}return out;}
export function crc16(s:string){let crc=0xffff;for(let i=0;i<s.length;i++){crc^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)crc=crc&0x8000?((crc<<1)^0x1021)&0xffff:(crc<<1)&0xffff;}return crc.toString(16).toUpperCase().padStart(4,'0');}
/** Đọc chuỗi trong mã VietQR. Trả null nếu không phải mã chuyển khoản VietQR. */
export function parseVietQR(payload:string):QrInfo|null{
 const top=tlv(payload.trim());const m38=top['38'];if(!m38)return null;const merchant=tlv(m38);if(merchant['00']!=='A000000727'||!merchant['01'])return null;
 const bene=tlv(merchant['01']);const bin=bene['00'],account=bene['01'];if(!bin||!account||!/^\d{6}$/.test(bin)||!/^[0-9A-Za-z]{4,24}$/.test(account))return null;
 const amount=top['54']?Number(top['54']):undefined;const extra=top['62']?tlv(top['62']):{};const p=payload.trim();const idx=p.lastIndexOf('6304');
 return {bin,bankCode:banks.find(b=>b.bin===bin)?.code||`BIN ${bin}`,account,amount:Number.isFinite(amount)?amount:undefined,note:extra['08'],name:top['59'],crcValid:idx>=0&&crc16(p.slice(0,idx+4))===p.slice(idx+4,idx+8).toUpperCase()};
}
/** Tạo chuỗi VietQR (dùng cho ảnh mẫu và test). */
export function buildVietQR(bin:string,account:string,amount?:number,note?:string){
 const f=(id:string,v:string)=>id+String(v.length).padStart(2,'0')+v;
 const bene=f('00',bin)+f('01',account);const m38=f('00','A000000727')+f('01',bene)+f('02','QRIBFTTA');
 let s=f('00','01')+f('01',amount?'12':'11')+f('38',m38)+f('53','704')+(amount?f('54',String(amount)):'')+f('58','VN')+(note?f('62',f('08',note)):'')+'6304';
 return s+crc16(s);
}

// ---------- Tín hiệu ----------
export function contextSignals(t:Transfer,ctx:Context|undefined,text:string):Signal[]{
 if(!ctx)return [];const out:Signal[]=[...socialSignals(ctx)];const add=(code:string,title:string,detail:string,source:string)=>out.push({code,title,detail,source});
 // Lần trước người dùng vẫn chuyển dù đã được cảnh báo và đã được nói trước kẻ gian sẽ làm gì; nay lại chuyển thêm cho chính người này.
 if(ctx.pinned)add('FORECAST_REPEAT','Bạn đang chuyển thêm cho người nhận đã được cảnh báo','Lừa đảo chuyển khoản thường gồm nhiều lần chuyển: lần đầu chỉ là mồi, sau đó người nhận viện lý do để đòi thêm. Đọc lại lời dự đoán bên trên trước khi chuyển.','Lời dự đoán đã ghim vào người nhận');
 const cn=ctx.chatName;const cnSrc='Đối chiếu tên trong ảnh với chủ tài khoản';
 if(cn?.verdict==='mismatch'&&cn.asksMoney)add('CHAT_NAME_MISMATCH','Người nhắn xin tiền khác tên chủ tài khoản nhận',`Người nhắn hiển thị “${cn.display}” nhưng tài khoản nhận tiền đứng tên ${cn.holder}. Đây là kiểu lừa đảo rất hay gặp: nick Facebook, Zalo của người quen bị chiếm, kẻ gian nhắn mượn tiền gấp rồi đưa tài khoản của người khác. Hãy gọi điện hoặc gọi video cho chính người quen trước khi chuyển.`,cnSrc);
 else if(cn?.verdict==='mismatch')add('NAME_MISMATCH','Tên người nhắn khác tên chủ tài khoản',`Người nhắn hiển thị “${cn.display}” nhưng tài khoản nhận đứng tên ${cn.holder}. Hãy xác nhận qua cuộc gọi trước khi chuyển.`,cnSrc);
 else if(cn?.verdict==='partial')add('CHAT_NAME_PARTIAL','Tên người nhắn chỉ khớp một phần với chủ tài khoản',`Người nhắn hiển thị “${cn.display}”, chủ tài khoản là ${cn.holder}. Hãy hỏi lại qua cuộc gọi.`,cnSrc);
 const a=ctx.answers;const src='Câu trả lời của bạn';
 if(a.purpose==='authority')add('AUTHORITY_CLAIM','Mạo danh cơ quan chức năng','Công an, tòa án, cơ quan thuế không yêu cầu chuyển tiền vào tài khoản cá nhân hay “tài khoản tạm giữ” qua điện thoại hoặc tin nhắn.',src);
 if(a.purpose==='task')add('TASK_SCAM','Kịch bản làm nhiệm vụ nhận hoa hồng','Lừa đảo “việc nhẹ lương cao”: trả thưởng vài lần đầu, sau đó yêu cầu nạp số tiền ngày càng lớn để “rút tiền”.',src);
 if(a.purpose==='invest'&&ONLINE.includes(a.channel))add('INVEST_SCAM','Lời mời đầu tư qua mạng xã hội','Đầu tư qua người lạ hoặc nhóm chat, hứa lợi nhuận cao, là kịch bản lừa đảo phổ biến. Chỉ đầu tư qua công ty được cấp phép.',src);
 if(a.purpose==='loan')add('LOAN_FEE','Vay tiền nhưng phải chuyển phí trước','Tổ chức cho vay hợp pháp trừ phí vào khoản vay, không yêu cầu chuyển “phí giải ngân”, “phí bảo hiểm khoản vay” trước.',src);
 if(a.purpose==='reward')add('REWARD_FEE','Phải trả tiền để nhận thưởng hoặc hoàn tiền','Chương trình thật không yêu cầu bạn chuyển tiền trước để nhận quà, hoàn tiền hay giải thưởng.',src);
 if(a.purpose==='family'&&!['inperson','saved_contact'].includes(a.channel))add('FAMILY_IMPERSONATION','Có thể bị mạo danh người thân','Tài khoản Zalo, Facebook của người thân có thể bị chiếm; giọng nói và video cũng có thể bị giả bằng AI. Gọi lại số điện thoại bạn đã lưu.',src);
 if(['shopping','secondhand','deposit','ticket'].includes(a.purpose)&&a.neverMet&&ONLINE.includes(a.channel))add('STRANGER_ONLINE','Đặt cọc hoặc mua hàng với người lạ trên mạng','Chưa từng gặp, liên lạc qua mạng xã hội. Ưu tiên thanh toán qua sàn có bảo vệ người mua hoặc nhận hàng rồi trả tiền.',src);
 if(a.purpose==='medical'&&!['inperson','saved_contact'].includes(a.channel))add('EMERGENCY_CLAIM','Báo tin người thân cấp cứu, tai nạn','Kẻ gian thường giả bác sĩ, giáo viên hoặc người quen báo tin khẩn để đòi chuyển viện phí ngay. Gọi trực tiếp cho người thân hoặc bệnh viện qua số bạn tự tìm.',src);
 if(a.purpose==='online_friend')add('ONLINE_FRIEND','Người quen qua mạng nhờ chuyển tiền','Bạn chưa xác minh được danh tính thật của người này. Không chuyển tiền cho người chưa từng gặp, dù đã trò chuyện lâu.',src);
 if(a.channel==='dating')add('ROMANCE','Quen qua ứng dụng hẹn hò, kết bạn','Kịch bản thường gặp: tạo dựng tình cảm rồi nhờ chuyển tiền, rủ đầu tư hoặc nhận quà.',src);
 if(a.purpose==='unlock')add('UNLOCK_FEE','Phải trả phí để mở khóa hoặc xác minh tài khoản','Ngân hàng, ví điện tử và sàn giao dịch không yêu cầu chuyển tiền để mở khóa, xác minh hay nâng hạn mức tài khoản.',src);
 if(a.purpose==='parcel')add('PARCEL_FEE','Phải trả phí để nhận quà, bưu kiện','Kịch bản “gửi quà từ nước ngoài”: người lạ báo quà bị giữ ở hải quan và đòi phí. Hải quan không thu tiền qua tài khoản cá nhân.',src);
 if(a.purpose==='job_fee')add('JOB_FEE','Phải trả phí trước để được nhận việc','Doanh nghiệp tuyển dụng thật không thu tiền cọc, phí đồng phục hay phí hồ sơ qua chuyển khoản cá nhân.',src);
 if(a.purpose==='mistaken')add('MISTAKEN_TRANSFER','Bị đòi trả lại tiền “chuyển nhầm”','Đừng tự chuyển trả. Liên hệ ngân hàng của bạn để hoàn trả đúng quy trình; kẻ gian có thể đòi trả vào tài khoản khác hoặc giả công an đòi tiền.',src);
 if(a.purpose==='charity'&&ONLINE.includes(a.channel))add('CHARITY_UNVERIFIED','Kêu gọi từ thiện qua mạng','Chỉ ủng hộ qua tài khoản công khai của tổ chức, Mặt trận Tổ quốc hoặc báo chí; kiểm tra tài khoản trên trang chính thức.',src);
 if(a.purpose==='utility'&&['stranger','sms','web','social'].includes(a.channel))add('UTILITY_IMPERSONATION','Có thể mạo danh điện lực, nhà mạng','Điện lực, nhà mạng không gọi điện đòi chuyển khoản vào tài khoản cá nhân. Thanh toán trong ứng dụng chính thức.',src);
 if(a.urgent)add('URGENCY','Bạn đang bị hối thúc hoặc dọa','Kẻ gian tạo áp lực thời gian để bạn không kịp kiểm tra. Tổ chức thật cho bạn thời gian xác minh.',src);
 if(a.threatened)add('THREAT_LEGAL','Bị nói là liên quan vụ án, nợ xấu hoặc vi phạm pháp luật','Cơ quan chức năng làm việc bằng giấy mời và trực tiếp, không yêu cầu chuyển tiền để “chứng minh trong sạch”.',src);
 if(a.accountChanged)add('ACCOUNT_CHANGED','Người nhận vừa đổi số tài khoản','Kẻ gian chiếm tài khoản chat hoặc email để báo “đổi số tài khoản nhận tiền”. Gọi lại người nhận qua số bạn đã biết để xác nhận.',src);
 if(a.nameMismatch)add('NAME_MISMATCH','Tên chủ tài khoản khác người bạn định chuyển','Lý do “tài khoản của người nhà, của kế toán” thường được dùng để lừa. Chỉ chuyển khi đã xác nhận qua kênh độc lập.',src);
 if(a.newContact)add('NEW_CONTACT_CHANNEL','Người quen liên lạc bằng số hoặc tài khoản mới','Tài khoản cũ có thể đã bị chiếm, tài khoản mới có thể là giả. Gọi lại số điện thoại bạn đã lưu từ trước.',src);
 if(a.profit)add('PROFIT_PROMISE','Được hứa lợi nhuận, hoa hồng hoặc quà','Lời hứa lợi nhuận cao, nhận quà phải trả phí trước là mồi nhử phổ biến.',src);
 if(a.clickedLink)add('CLICKED_LINK','Được gửi link hoặc mã QR lạ','Không đăng nhập ngân hàng qua link người khác gửi. Nếu đã nhập mật khẩu, đổi mật khẩu ngay.',src);
 if(a.paidBefore)add('ESCALATING_DEMAND','Đã chuyển một lần và bị đòi thêm','Bị đòi thêm “phí rút tiền”, “phí xác minh” sau khoản đầu là dấu hiệu rõ của lừa đảo. Dừng chuyển tiếp.',src);
 if(a.remote)add('REMOTE_CONTROL','Bị yêu cầu cài ứng dụng, chia sẻ màn hình hoặc đọc OTP','Đây là cách kẻ gian chiếm quyền điều khiển điện thoại và tài khoản. Ngắt kết nối và không làm theo.',src);
 if(a.secret)add('SECRECY','Bị dặn giữ bí mật','Yêu cầu giữ bí mật, không hỏi ngân hàng hay người thân là dấu hiệu thao túng tâm lý.',src);
 if(a.onCall){if(a.remote||a.secret||a.purpose==='authority')add('CALL_COACHING','Đang bị hướng dẫn chuyển tiền qua điện thoại','Bạn đang nghe máy trong lúc bị yêu cầu chuyển tiền và có thêm dấu hiệu thao túng. Hãy cúp máy trước.',src);else add('ON_CALL','Đang nghe điện thoại khi chuyển tiền','Nhiều vụ lừa đảo xảy ra khi nạn nhân được hướng dẫn trực tiếp qua điện thoại. Cúp máy, tự kiểm tra lại rồi mới quyết định.',src);}
 if(ctx.phoneHit&&ctx.phoneHit.reports>0)add('PHONE_REPORTED','Số điện thoại đã bị báo cáo',`Số ******${ctx.phoneHit.phone.slice(-4)} có ${ctx.phoneHit.reports} báo cáo · Kịch bản: ${ctx.phoneHit.category}.`,'Kho số điện thoại demo');
 if(ctx.phoneHit&&!ctx.phoneHit.reports&&ctx.phoneHit.userReports)add('USER_REPORTED','Có người dùng báo cáo số điện thoại này',`Số ******${ctx.phoneHit.phone.slice(-4)}: ${ctx.phoneHit.userReports} báo cáo từ người dùng, chưa được xác minh.`,'Báo cáo cộng đồng');
 for(const d of ctx.domainHits||[]){if(d.reports>0)add('DOMAIN_REPORTED','Đường link đã bị báo cáo',`${d.domain}: ${d.reports} báo cáo · ${d.category}.`,'Kho tên miền demo');else if(d.userReports)add('USER_REPORTED','Có người dùng báo cáo đường link này',`${d.domain}: ${d.userReports} báo cáo từ người dùng, chưa được xác minh.`,'Báo cáo cộng đồng');}
 const reported=new Set((ctx.domainHits||[]).filter(d=>d.reports>0).map(d=>d.domain));
 for(const s of linkCheckSignals(ctx.linkChecks||[]))out.push(s);
 for(const raw of extractDomains(text+'\n'+(ctx.linkText||''))){const f=checkDomain(raw);if(reported.has(f.domain)||!f.issues.length)continue;
  const imp=f.issues.some(i=>i.includes('không phải tên miền chính thức')||i.includes('.gov.vn')||i.includes('.apk'));
  add(imp?'LINK_IMPERSONATION':'LINK_SUSPICIOUS',imp?'Đường link giả mạo':'Đường link đáng ngờ',`${f.domain}: ${f.issues.join(' ')}`,'Phân tích đường link');}
 const q=ctx.qr;
 if(q){const acct=t.account.replace(/\D/g,'');const bankMismatch=!!t.bank&&t.bank!=='Ngân hàng khác'&&q.bankCode!==t.bank;
  if(!q.crcValid)add('QR_INVALID','Mã QR bị lỗi kiểm tra','Mã kiểm tra (CRC) của QR không khớp: mã có thể bị chỉnh sửa hoặc in lỗi.','Mã QR trong ảnh');
  if((acct&&q.account!==acct)||bankMismatch)add('QR_MISMATCH','Mã QR không khớp thông tin chuyển',`QR ghi ${q.bankCode} · ******${q.account.slice(-4)}; lệnh chuyển ghi ${t.bank||'chưa chọn'} · ******${acct.slice(-4)||'----'}. Kiểu lừa dán đè hoặc gửi QR khác người bán.`,'Mã QR trong ảnh');
  else if(acct)add('QR_MATCH','Mã QR khớp tài khoản nhận',`QR ghi ${q.bankCode} · ******${q.account.slice(-4)}.`,'Mã QR trong ảnh');
  if(q.amount&&t.amount&&q.amount!==t.amount)add('AMOUNT_MISMATCH','Số tiền trong QR khác số tiền chuyển',`QR: ${q.amount.toLocaleString('vi-VN')} đ · Lệnh: ${t.amount.toLocaleString('vi-VN')} đ.`,'Mã QR trong ảnh');}
 return out;
}

/** Bước tiếp theo cụ thể theo kịch bản. */
export function nextSteps(codes:string[],a:Answers):string[]{
 const s:string[]=[];const has=(c:string)=>codes.includes(c);
 if(has('CALL_COACHING')||has('ON_CALL'))s.push('Cúp máy ngay. Không làm theo hướng dẫn qua điện thoại trong lúc chuyển tiền.');
 if(has('REMOTE_CONTROL'))s.push('Gỡ ứng dụng lạ vừa cài, tắt chia sẻ màn hình, đổi mật khẩu ngân hàng và gọi hotline ngân hàng để khóa tạm tài khoản nếu đã cung cấp OTP.');
 if(has('AUTHORITY_CLAIM'))s.push('Đến trực tiếp trụ sở công an gần nhất hoặc gọi 113 để hỏi. Cơ quan chức năng làm việc bằng giấy mời, không qua chuyển khoản.');
 if(has('FAMILY_IMPERSONATION'))s.push('Gọi lại người thân bằng số điện thoại bạn đã lưu từ trước, hoặc hỏi một chi tiết chỉ hai người biết.');
 if(has('TASK_SCAM')||has('INVEST_SCAM'))s.push('Dừng nạp thêm tiền. Số tiền “lãi” hiển thị trên trang web của họ không rút được.');
 if(has('LOAN_FEE')||has('REWARD_FEE'))s.push('Không chuyển phí trước. Kiểm tra tổ chức trên trang chính thức của Ngân hàng Nhà nước hoặc doanh nghiệp.');
 if(has('QR_MISMATCH'))s.push('Hỏi lại người bán số tài khoản qua kênh khác; kiểm tra QR có bị dán đè không.');
 if(has('LINK_IMPERSONATION')||has('DOMAIN_REPORTED')||has('LINK_SUSPICIOUS'))s.push('Không bấm link và không nhập thông tin đăng nhập. Tự gõ địa chỉ trang chính thức hoặc mở ứng dụng chính thức.');
 if(has('STRANGER_ONLINE'))s.push('Ưu tiên thanh toán qua sàn có bảo vệ người mua, hoặc nhận hàng rồi mới trả tiền.');
 if(has('PHONE_REPORTED'))s.push('Chặn số điện thoại này và không gọi lại theo số họ cung cấp.');
 if(has('EMERGENCY_CLAIM'))s.push('Gọi trực tiếp cho người thân, hoặc gọi bệnh viện qua số bạn tự tra cứu. Bệnh viện không yêu cầu chuyển viện phí vào tài khoản cá nhân.');
 if(has('UNLOCK_FEE')||has('PARCEL_FEE')||has('JOB_FEE'))s.push('Không chuyển phí. Liên hệ tổ chức qua tổng đài hoặc trang web chính thức để kiểm tra.');
 if(has('MISTAKEN_TRANSFER'))s.push('Gọi tổng đài ngân hàng của bạn, đề nghị ngân hàng xử lý khoản chuyển nhầm.');
 if(has('ACCOUNT_CHANGED')||has('NAME_MISMATCH')||has('NEW_CONTACT_CHANNEL'))s.push('Gọi lại người nhận bằng số điện thoại bạn đã lưu từ trước để xác nhận số tài khoản và tên người nhận.');
 if(has('ESCALATING_DEMAND'))s.push('Không chuyển thêm. Liên hệ ngân hàng để tra soát khoản đã chuyển và trình báo công an.');
 if(has('SOCIAL_REPORTED'))s.push('Không tiếp tục giao dịch với trang này. Chặn và báo cáo trang trên Facebook.');
 if(has('RECIPIENT_FLAGGED'))s.push('Không chuyển tiền khi chưa xác minh. Liên hệ người nhận qua số điện thoại bạn đã lưu từ trước, hoặc hỏi ngân hàng của bạn qua tổng đài chính thức.');
 if(has('QR_FROM_IMAGE')||has('PASTED_ACCOUNT'))s.push('Đối chiếu tên chủ tài khoản ở bước 2 với người bạn định chuyển. Nếu khác, đừng chuyển.');
 if(has('NEW_RECIPIENT')&&!s.length)s.push('Nếu đây là người bán hoặc người lạ trên mạng, cân nhắc chỉ cọc một phần hoặc thanh toán khi nhận hàng.');
 if(has('APP_SWITCH')||has('AMOUNT_EDITS')||has('REPEAT_ATTEMPTS'))s.push('Nếu đang có người nhắn tin hoặc gọi điện hướng dẫn bạn chuyển tiền, hãy tạm dừng và tự kiểm tra lại.');
 if(!s.length)s.push(a.purpose?'Đối chiếu tên người nhận, số tiền và chứng từ qua kênh bạn đã biết trước khi chuyển.':'Gọi người nhận qua số đã lưu hoặc liên hệ tổ chức bằng kênh chính thức. Xác nhận lại tài khoản và mục đích thanh toán.');
 return s;
}

// ---------- Hiểu nội dung "Khác" do người dùng tự nhập hoặc nói ----------
export interface Interpretation {code:string;label:string;mode:'model'|'rules';note?:string}
const foldVi=(x:string)=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const PURPOSE_RULES:[Purpose,RegExp][]=[
 ['authority',/cong an|toa an|vien kiem sat|co quan thue|canh sat|dieu tra|tai khoan tam giu|chung minh trong sach/],
 ['unlock',/mo khoa|xac minh tai khoan|nang han muc|kich hoat tai khoan|bi khoa tai khoan|phi xac thuc/],
 ['parcel',/hai quan|buu kien|qua tu nuoc ngoai|gui qua|nhan qua|kien hang/],
 ['mistaken',/chuyen nham|nham tai khoan|tra lai tien/],
 ['medical',/cap cuu|tai nan|benh vien|vien phi|nam vien|phau thuat/],
 ['task',/nhiem vu|viec nhe|chot don|lam online|hoa hong|like video|danh gia san pham/],
 ['job_fee',/xin viec|phi tuyen dung|dong phuc|phi ho so viec|coc lam viec|khoa hoc/],
 ['loan',/vay|giai ngan|khoan vay/],
 ['invest',/dau tu|tien ao|coin|crypto|chung khoan|forex|ngoai hoi|san giao dich|loi nhuan/],
 ['reward',/trung thuong|trung giai|nhan thuong|hoan tien|qua tang|tri an/],
 ['charity',/tu thien|quyen gop|ung ho/],
 ['utility',/tien dien|tien nuoc|internet|cuoc dien thoai|nha mang|dien luc/],
 ['rent',/tien nha|tien phong|chung cu|phi quan ly/],
 ['salary',/luong|tien cong|giup viec|tho /],
 ['ticket',/ve may bay|tour|khach san|homestay|ve xe/],
 ['deposit',/dat coc|tien coc|coc /],
 ['secondhand',/do cu|thanh ly|pass lai/],
 ['shopping',/mua hang|mua do|shop|don hang|ship/],
 ['online_friend',/quen qua mang|ban tren mang|nguoi yeu qua mang/],
 ['family',/bo |me |anh |chi |em |con |chau |vo |chong |ban be|ban than|nguoi nha/],
 ['bill',/hoc phi|tra no|hoa don/],
];
const CHANNEL_RULES:[Channel,RegExp][]=[
 ['dating',/hen ho|tinder|ket ban/],['sms',/sms|tin nhan.*(ngan hang|brandname)|email/],['marketplace',/shopee|lazada|tiki|tiktok shop|san thuong mai/],
 ['group',/nhom|hoi nhom|group|telegram/],['web',/quang cao|trang web|website|ung dung la|app la|link/],
 ['stranger',/so la|nguoi la|goi den|khong quen/],['social',/zalo|facebook|messenger|tiktok|instagram|mang xa hoi/],
 ['saved_contact',/so da luu|danh ba/],['inperson',/truc tiep|gap mat|quen biet|hang xom|dong nghiep/],
];
const SITUATION_RULES:[Situation,RegExp][]=[
 ['remote',/otp|ma xac thuc|cai (ung dung|app)|chia se man hinh|teamviewer|ultraviewer|anydesk|dieu khien tu xa/],
 ['threatened',/vu an|truy na|rua tien|no xau|vi pham|bat giu|khoi to|lien quan/],
 ['urgent',/gap|ngay lap tuc|han chot|trong \d+ ?phut|khoa tai khoan|phat tien|het han/],
 ['secret',/bi mat|dung noi|khong noi|dung hoi/],
 ['accountChanged',/doi (so )?tai khoan|doi stk|tai khoan moi|doi nguoi nhan/],
 ['nameMismatch',/ten khac|khong dung ten|tai khoan cua (nguoi nha|ke toan|vo|chong|me|em)/],
 ['newContact',/so moi|nick moi|zalo moi|facebook moi|tai khoan moi lien lac/],
 ['paidBefore',/chuyen roi|da chuyen|them tien|phi rut|nop them|lan nua/],
 ['profit',/loi nhuan|hoa hong|lai cao|qua tang|trung thuong|hoan tien/],
 ['clickedLink',/link|duong dan|bam vao|quet ma|dang nhap/],
 ['onCall',/dang goi|goi video|dang nghe may|tren dien thoai/],
 ['neverMet',/chua gap|khong quen|nguoi la/],
];
/** Phân loại nội dung tự nhập theo từ khóa. Không khớp thì giữ "other". */
export function interpretByRules(kind:'purpose'|'channel'|'situation',text:string):Interpretation{
 const t=' '+foldVi(text)+' ';const rules=kind==='purpose'?PURPOSE_RULES:kind==='channel'?CHANNEL_RULES:SITUATION_RULES;const list=kind==='purpose'?purposes:kind==='channel'?channels:situations;
 const hit=(rules as [string,RegExp][]).find(([,re])=>re.test(t));const code=hit?hit[0]:'other';
 return {code,label:(list as [string,string][]).find(([c])=>c===code)?.[1]||'Khác',mode:'rules'};
}
export const allowedCodes=(kind:'purpose'|'channel'|'situation')=>(kind==='purpose'?purposes:kind==='channel'?channels:situations).map(([c])=>c).filter(c=>c);

// ---------- Link trang cá nhân mạng xã hội ----------
// Chỉ phân tích chính đường link, KHÔNG truy cập hay thu thập nội dung trang (điều khoản của nền tảng và quyền riêng tư của người khác).
export interface SocialLink {valid:boolean;platform:'Facebook'|'Messenger'|'Zalo'|'TikTok'|'Instagram'|null;kind:'profile'|'page'|'group'|'post'|'login'|'share'|'unknown';key:string|null;handle:string|null;issues:string[];official:boolean}
const SOCIAL_HOSTS:Record<string,SocialLink['platform']>={'facebook.com':'Facebook','fb.com':'Facebook','fb.me':'Facebook','m.me':'Messenger','zalo.me':'Zalo','tiktok.com':'TikTok','instagram.com':'Instagram'};
export function checkSocialLink(raw:string):SocialLink{
 const out:SocialLink={valid:false,platform:null,kind:'unknown',key:null,handle:null,issues:[],official:false};
 const s=raw.trim();if(!s)return out;let u:URL;try{u=new URL(/^https?:\/\//i.test(s)?s:'https://'+s);}catch{return out;}
 const host=u.hostname.toLowerCase().replace(/^(www|m|web|mbasic|touch|vi-vn)\./,'');out.valid=/\./.test(host);if(!out.valid)return out;
 const platform=SOCIAL_HOSTS[host];
 if(!platform){
  const flat=host.replace(/[^a-z0-9]/g,'');
  if(shorteners.includes(host))out.issues.push('Link rút gọn che giấu trang đích. Hãy mở thẳng trang trong ứng dụng Facebook.');
  else if(/faceb|facebo|fbook|fb(login|verify|xacminh|hotro|support)|messenger|zal0|zalo|tiktok|instagr/.test(flat))out.issues.push(`Tên miền ${host} giả dạng mạng xã hội nhưng không phải trang chính thức.`);
  else out.issues.push('Đây không phải link Facebook, Zalo, TikTok hay Instagram.');
  return out;}
 out.platform=platform;out.official=true;const parts=u.pathname.split('/').filter(Boolean);const first=(parts[0]||'').toLowerCase();
 if(/^(login|checkpoint|recover|login\.php|confirmemail\.php|two_step_verification)$/.test(first)||u.pathname.includes('/login')){out.kind='login';out.issues.push('Link dẫn tới trang đăng nhập hoặc xác minh, không phải trang cá nhân. Không đăng nhập qua link người khác gửi.');return out;}
 if(platform==='Facebook'){
  if(first==='profile.php'&&u.searchParams.get('id')){out.kind='profile';out.handle=u.searchParams.get('id');}
  else if(first==='people'&&parts[2]){out.kind='profile';out.handle=parts[2];}
  else if(first==='groups'){out.kind='group';out.handle=parts[1]||null;}
  else if(first==='share'||host==='fb.me'){out.kind='share';out.issues.push('Link chia sẻ không cho biết trang đích. Hãy mở trang rồi sao chép link trang cá nhân.');}
  else if(['permalink.php','story.php','photo','photo.php','watch','reel','posts'].includes(first)||parts.includes('posts')){out.kind='post';out.handle=first.endsWith('.php')?null:first;}
  else if(first&&!first.includes('.php')){out.kind=parts[1]==='about'||parts.length===1?'profile':'page';out.handle=first;}
 }else if(platform==='TikTok'&&first.startsWith('@')){out.kind='profile';out.handle=first.slice(1);}
 else if(first){out.kind='profile';out.handle=first;}
 if(out.handle)out.key=`${platform.toLowerCase()}:${out.handle.toLowerCase()}`;
 return out;}
/** Gợi ý tự kiểm tra trang cá nhân (người dùng tự xem, ứng dụng không truy cập). */
export const socialChecklist=['Tài khoản mới lập, ít bạn bè, ảnh đại diện mới đổi','Ít bài đăng cá nhân, bài đăng toàn quảng cáo hoặc ảnh sản phẩm lấy trên mạng','Fanpage: xem mục “Minh bạch trang” để biết ngày tạo và số lần đổi tên','Tìm ảnh đại diện bằng Google Lens xem có phải ảnh của người khác','Gọi video hoặc gặp trực tiếp trước khi chuyển tiền; người thân nhờ chuyển thì gọi lại số đã lưu'];
export function socialSignals(ctx:Context):Signal[]{
 const out:Signal[]=[];if(!ctx.socialLink)return out;const add=(code:string,title:string,detail:string,source:string)=>out.push({code,title,detail,source});
 const l=checkSocialLink(ctx.socialLink);if(!l.valid)return out;
 if(!l.official&&l.issues.length)add(l.issues[0].includes('giả dạng')?'LINK_IMPERSONATION':'LINK_SUSPICIOUS',l.issues[0].includes('giả dạng')?'Link giả mạo mạng xã hội':'Link mạng xã hội đáng ngờ',l.issues[0],'Phân tích link mạng xã hội');
 if(l.kind==='login')add('LINK_SUSPICIOUS','Link dẫn tới trang đăng nhập',l.issues[0],'Phân tích link mạng xã hội');
 const h=ctx.socialHit;
 if(h&&h.reports>0)add('SOCIAL_REPORTED','Trang cá nhân này đã bị báo cáo lừa đảo',`Kịch bản được báo cáo: ${h.category}. Không chuyển tiền khi chưa xác minh qua kênh độc lập.`,'Kho trang cá nhân bị báo cáo (demo)');
 else if(h&&h.userReports)add('USER_REPORTED','Có người dùng báo cáo trang cá nhân này','Báo cáo từ cộng đồng, chưa được xác minh.','Báo cáo cộng đồng');
 return out;}

const THREAT:Record<string,string>={SOCIAL_ENGINEERING:'trang lừa đảo, giả mạo để lấy thông tin',MALWARE:'trang phát tán mã độc',UNWANTED_SOFTWARE:'phần mềm không mong muốn',POTENTIALLY_HARMFUL_APPLICATION:'ứng dụng có hại'};
const hostOf=(u:string)=>{try{return new URL(u).hostname.toLowerCase().replace(/^www\./,'');}catch{return '';}};
/** Tín hiệu từ kiểm tra link ở máy chủ. Dùng lại mã tín hiệu sẵn có để mức rủi ro tính như các link khác. */
export function linkCheckSignals(checks:LinkCheck[]):Signal[]{
 const out:Signal[]=[];const add=(code:string,title:string,detail:string,source:string)=>out.push({code,title,detail,source});
 for(const c of checks){const start=hostOf(c.url),end=c.finalHost.replace(/^www\./,'');
  if(c.safeBrowsing.threats.length)add('DOMAIN_REPORTED','Google đã cảnh báo đường link này',`${end}: bị Google xếp vào ${c.safeBrowsing.threats.map(t=>THREAT[t]||t).join(', ')}. Không mở link, không đăng nhập.`,'Google Safe Browsing');
  if(c.hops>0&&end&&end!==start){const f=checkDomain(end);
   if(f.issues.length){const imp=f.issues.some(i=>i.includes('chính thức')||i.includes('Meta')||i.includes('.gov.vn'));add(imp?'LINK_IMPERSONATION':'LINK_SUSPICIOUS',imp?'Link chuyển hướng tới trang giả mạo':'Link chuyển hướng tới trang đáng ngờ',`${start} thực ra dẫn tới ${end}. ${f.issues.join(' ')}`,'Lần theo chuyển hướng của link');}}
  if(c.age&&c.age.days<30)add('LINK_SUSPICIOUS','Tên miền mới đăng ký',`${end} mới đăng ký ${c.age.days} ngày (từ ${c.age.registered}). Trang lừa đảo thường dùng tên miền vừa lập rồi bỏ sau vài tuần.`,'Tra cứu RDAP');}
 return out;}
