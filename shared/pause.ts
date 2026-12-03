// PAUSE: lớp phát hiện giao dịch bất thường trước khi chuyển tiền (theo tài liệu "PAUSE AI").
// Module thuần: không gọi mạng, không đọc kho dữ liệu. Dùng chung cho server, trình duyệt và test.
//
// Nguyên tắc áp dụng:
//  1. Bất thường không phải là lừa đảo: một tín hiệu đơn lẻ chỉ là "Thông tin nhẹ".
//  2. Tín hiệu trung tâm: mức quen thuộc của người nhận + ngữ cảnh khởi tạo. Độ lệch số tiền là bổ trợ.
//  3. Can thiệp nhẹ nhất đủ dùng: "Xác minh" cần từ hai tín hiệu độc lập; "Tạm dừng" chỉ khi có tín hiệu đã xác minh.
//  4. Câu chữ chỉ nêu dữ kiện về chính người gửi, không lộ dòng tiền người nhận, không hiện ngưỡng, không nói "an toàn".
// Các ngưỡng dưới đây là giả định thiết kế, chưa được kiểm chứng trên vụ lừa thật.
import type {Signal} from './engine';

export type Familiarity='familiar'|'seen'|'new';
export type Intervention='none'|'info'|'verify'|'pause';
export interface SenderTx {time:string;bank:string;account:string;amount:number}
/** Đặc trưng phía người gửi, tính ở server từ lịch sử của chính người gửi (khi người dùng đồng ý). */
export interface SenderFeatures {
 familiarity:Familiarity; priorToRecipient:number; historyCount:number;
 amountRobustZ:number|null; amountAboveMost:boolean; personalWeight:number;
 newRecipients10min:number;
}
/** Ngữ cảnh khởi tạo và chuỗi thao tác trong phiên, tính ngay trên trình duyệt. */
export interface SessionContext {pastedAccount:boolean;qrFromImage:boolean;appSwitches:number;amountEdits:number;attempts:number}
export const emptySession=():SessionContext=>({pastedAccount:false,qrFromImage:false,appSwitches:0,amountEdits:0,attempts:0});

// ---- Ngưỡng nội bộ (không hiển thị cho người dùng) ----
const FAMILIAR_MIN=3;            // số lần đã chuyển để coi là "Quen"
const K_PRIOR=10;                // hằng số k trong trọng số cá nhân n/(n+k)
const Z_UNUSUAL=3;               // độ lệch bền vững để coi số tiền là lệch
const MIN_SCALE=50_000;          // sàn cho độ lệch tuyệt đối trung vị, tránh chia cho 0
const BURST_WINDOW_MS=10*60_000, BURST_MIN=2;
const APP_SWITCH_MIN=2, AMOUNT_EDIT_MIN=3, ATTEMPT_MIN=3;
/** Mức nền nhóm mặc định cho chuyển tiền P2P khi chưa đủ dữ liệu nhóm (giả định, cần thay bằng thống kê thật). */
export const DEFAULT_GROUP={median:500_000,mad:300_000};

export const median=(xs:number[])=>{if(!xs.length)return NaN;const s=[...xs].sort((a,b)=>a-b);const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2;};
export const mad=(xs:number[])=>{const m=median(xs);return median(xs.map(x=>Math.abs(x-m)));};
/** Mức nền nhóm: trung vị và độ lệch tuyệt đối trung vị của các giao dịch tương tự (gộp nhiều người dùng). */
export function groupBaseline(amounts:number[]){return amounts.length>=30?{median:median(amounts),mad:Math.max(mad(amounts),MIN_SCALE)}:DEFAULT_GROUP;}

export function senderFeatures(history:SenderTx[],t:{bank:string;account:string;amount:number},now=Date.now(),group=DEFAULT_GROUP):SenderFeatures{
 const past=history.filter(h=>Date.parse(h.time)<now);const key=(b:string,a:string)=>b+':'+a;const target=key(t.bank,t.account);
 const prior=past.filter(h=>key(h.bank,h.account)===target).length;
 const familiarity:Familiarity=prior>=FAMILIAR_MIN?'familiar':prior>0?'seen':'new';
 const amounts=past.map(h=>h.amount);const n=amounts.length;const w=n/(n+K_PRIOR);
 // Mức nền trộn: người mới dựa chủ yếu vào nhóm, càng nhiều lịch sử càng dựa vào chính mình.
 const center=n?w*median(amounts)+(1-w)*group.median:group.median;
 const scale=Math.max(MIN_SCALE,n?w*Math.max(mad(amounts),MIN_SCALE)+(1-w)*group.mad:group.mad);
 const z=t.amount>0?(t.amount-center)/(1.4826*scale):null;
 const sorted=[...amounts].sort((a,b)=>a-b);const p90=n>=5?sorted[Math.floor(0.9*(n-1))]:Infinity;
 // Người nhận mới khác trong 10 phút gần nhất (không tính người nhận hiện tại).
 const ordered=[...past].sort((a,b)=>a.time.localeCompare(b.time));
 const newRecent=new Set(ordered.filter((h,i)=>now-Date.parse(h.time)<=BURST_WINDOW_MS&&key(h.bank,h.account)!==target&&!ordered.slice(0,i).some(x=>key(x.bank,x.account)===key(h.bank,h.account))).map(h=>key(h.bank,h.account)));
 return {familiarity,priorToRecipient:prior,historyCount:n,amountRobustZ:z===null?null:Math.round(z*10)/10,amountAboveMost:t.amount>p90,personalWeight:Math.round(w*100)/100,newRecipients10min:newRecent.size};
}

// ---- Phân loại tín hiệu ----
/** Tín hiệu đã xác minh (danh sách cảnh báo) hoặc lời khai trực tiếp của người dùng về việc bị thao túng: đủ cho mức Tạm dừng. */
export const PAUSE_CODES=['RECIPIENT_FLAGGED','CHAT_NAME_MISMATCH','SOCIAL_REPORTED','THREAT_LEGAL','PHONE_REPORTED','DOMAIN_REPORTED','REMOTE_CONTROL','CALL_COACHING','AUTHORITY_CLAIM','SENSITIVE','CREDENTIAL_REQUEST'];
/** Dữ kiện mâu thuẫn rõ ràng: một mình đã đủ cho mức Xác minh. */
export const WEIGHT2_CODES=['FORECAST_REPEAT','QR_MISMATCH','ACCOUNT_MISMATCH','LINK_IMPERSONATION','TASK_SCAM','USER_REPORTED','UNLOCK_FEE','PARCEL_FEE','ACCOUNT_CHANGED','NAME_MISMATCH','ESCALATING_DEMAND'];
/** Dữ kiện trung tính hoặc trấn an. */
export const SAFE_CODES=['MATCH','QR_MATCH','FAMILIAR_RECIPIENT','SEEN_RECIPIENT','TRUSTED_RECIPIENT'];
/** Tín hiệu rất phổ biến ở giao dịch hợp lệ (người dùng thường sao chép số tài khoản): chỉ tính nửa. Hiệu chỉnh sau khi chạy chế độ bóng. */
export const HALF_CODES=['PASTED_ACCOUNT'];
/** Các tín hiệu cùng một cơ chế chỉ tính một lần (để bảo đảm "hai tín hiệu độc lập"). */
const GROUPS:Record<string,string>={QR_FROM_IMAGE:'init',PASTED_ACCOUNT:'init',APP_SWITCH:'init',AMOUNT_EDITS:'session',REPEAT_ATTEMPTS:'session',AMOUNT_UNUSUAL:'amount',AMOUNT_MISMATCH:'amount'};

export function decide(signals:Signal[]):{intervention:Intervention;weight:number}{
 const codes=[...new Set(signals.map(s=>s.code))];
 if(codes.some(c=>PAUSE_CODES.includes(c)))return {intervention:'pause',weight:99};
 const w1=(c:string)=>WEIGHT2_CODES.includes(c)?2:HALF_CODES.includes(c)?0.5:1;codes.sort((a,b)=>w1(b)-w1(a));
 const seenGroups=new Set<string>();let weight=0;
 for(const c of codes){if(SAFE_CODES.includes(c))continue;const g=GROUPS[c];if(g){if(seenGroups.has(g))continue;seenGroups.add(g);}weight+=WEIGHT2_CODES.includes(c)?2:HALF_CODES.includes(c)?0.5:1;}
 return {intervention:weight>=2?'verify':weight>0?'info':'none',weight};
}

const src={own:'Lịch sử chuyển tiền của bạn',session:'Thao tác trong phiên này',status:'Dữ liệu cảnh báo (mô phỏng SIMO)'};
/** Tín hiệu từ lịch sử người gửi và ngữ cảnh phiên. Câu chữ chỉ nêu dữ kiện của chính người gửi. */
export function behaviorSignals(sender:SenderFeatures|null|undefined,session:SessionContext|null|undefined,trusted=false):Signal[]{
 const out:Signal[]=[];const add=(code:string,title:string,detail:string,source:string)=>out.push({code,title,detail,source});
 if(sender){
  // Người nhận được người dùng đánh dấu tin cậy: không tính là người nhận mới (các tín hiệu khác vẫn giữ).
  if(trusted)add('TRUSTED_RECIPIENT','Người nhận bạn đã đánh dấu tin cậy','Bạn đã thêm người nhận này vào danh sách tin cậy. Nếu họ đột ngột đổi số tài khoản, hãy gọi lại để xác nhận.',src.own);
  else if(sender.familiarity==='new')add('NEW_RECIPIENT','Bạn chưa từng chuyển cho người nhận này','Người nhận mới tự nó không có nghĩa là lừa đảo, nhưng hãy chắc chắn bạn biết họ là ai.',src.own);
  else if(sender.familiarity==='familiar')add('FAMILIAR_RECIPIENT','Bạn đã chuyển cho người nhận này nhiều lần','Người nhận quen thuộc trong lịch sử của bạn. Vẫn kiểm tra lại nếu họ đột ngột đổi số tài khoản.',src.own);
  else add('SEEN_RECIPIENT','Bạn từng chuyển cho người nhận này','Có trong lịch sử chuyển tiền của bạn.',src.own);
  if(sender.amountRobustZ!==null&&sender.amountRobustZ>=Z_UNUSUAL&&(sender.historyCount<5||sender.amountAboveMost))
   add('AMOUNT_UNUSUAL',sender.personalWeight>=0.5?'Số tiền lớn hơn phần lớn giao dịch trước của bạn':'Số tiền cao hơn mức thường gặp ở các giao dịch tương tự',sender.personalWeight>=0.5?'So với thói quen chuyển tiền của chính bạn.':'Bạn chưa có nhiều lịch sử nên được so với nhóm người dùng tương tự.',src.own);
  // Tính cả người nhận hiện tại: tổng số người nhận mới trong cửa sổ ngắn đạt ngưỡng.
  if(!trusted&&sender.familiarity==='new'&&sender.newRecipients10min+1>=BURST_MIN)
   add('NEW_RECIPIENT_BURST','Bạn vừa chuyển cho nhiều người nhận mới trong thời gian ngắn','Chuyển liên tiếp cho nhiều người lạ là dấu hiệu thường gặp khi bị hướng dẫn chuyển tiền.',src.own);
 }
 if(!sender&&trusted)add('TRUSTED_RECIPIENT','Người nhận bạn đã đánh dấu tin cậy','Bạn đã thêm người nhận này vào danh sách tin cậy.',src.own);
 if(session){
  if(session.qrFromImage)add('QR_FROM_IMAGE','Mã QR được quét từ ảnh chụp màn hình hoặc ảnh trong máy','Kẻ gian thường gửi ảnh mã QR qua tin nhắn. Hãy chắc chắn ảnh đến từ người bán bạn tin tưởng.',src.session);
  if(session.pastedAccount)add('PASTED_ACCOUNT','Số tài khoản được dán từ nơi khác','Ví dụ dán từ tin nhắn hay mạng xã hội. Kiểm tra lại tên người nhận ở bước tiếp theo.',src.session);
  if(session.appSwitches>=APP_SWITCH_MIN)add('APP_SWITCH','Bạn chuyển qua lại giữa ứng dụng khác và trang này nhiều lần','Thường gặp khi đang được ai đó nhắn tin hoặc gọi điện hướng dẫn chuyển tiền.',src.session);
  if(session.amountEdits>=AMOUNT_EDIT_MIN)add('AMOUNT_EDITS','Số tiền được sửa nhiều lần','Nếu có người yêu cầu bạn đổi số tiền, hãy dừng lại hỏi lý do.',src.session);
  if(session.attempts>=ATTEMPT_MIN)add('REPEAT_ATTEMPTS','Bạn đã thử giao dịch này nhiều lần','Nếu đang bị hối thúc, hãy tạm dừng và xác minh qua kênh khác.',src.session);
 }
 return out;
}

/** Câu chữ 4 mức, viết ngắn để người lớn tuổi đọc là hiểu. Không dùng chữ "an toàn": ứng dụng không bảo đảm được điều đó. */
export const interventionText:Record<Intervention,{badge:string;title:string;lead:string}>={
 none:{badge:'Mức 1 · Bình thường',title:'Chưa thấy dấu hiệu lừa đảo',lead:'Giao dịch giống những lần bạn vẫn chuyển. Bạn chỉ cần xem lại tên người nhận rồi chuyển.'},
 info:{badge:'Mức 2 · Cần để ý',title:'Có một điểm cần để ý',lead:'Có một điều khác với mọi khi. Đọc lý do bên dưới, thấy ổn thì chuyển.'},
 verify:{badge:'Mức 3 · Nên kiểm tra lại',title:'Nên kiểm tra lại trước khi chuyển',lead:'Giao dịch này khác với thói quen của bạn'},
 pause:{badge:'Mức 4 · Cảnh báo',title:'Có dấu hiệu lừa đảo',lead:'Đừng chuyển tiền lúc này. Hãy gọi cho người nhận hoặc ngân hàng bằng số điện thoại bạn đã biết để kiểm tra.'},
};
