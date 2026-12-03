import { findAmounts } from './money';
import { accountsIn, amountsIn, payableAmount, missingFacts, credentialRequest, type MissingFact } from './evidence';
import bankData from '../data/banks.json';
import {contextSignals,type Context} from './context';
import {behaviorSignals,decide,SAFE_CODES as PAUSE_SAFE,type Intervention} from './pause';
export interface Bank {bin:string;code:string;name:string}
export const banks:Bank[]=bankData.banks;
/**
 * Trạng thái của tài khoản nhận, như hệ thống cảnh báo SIMO trả về: chỉ cho biết có trong danh sách cảnh báo hay không.
 * Không chứa dòng tiền, số giao dịch hay đối tác của người nhận (thông tin khách hàng được bảo mật).
 */
export interface RecipientStatus {flagged:boolean;userReports:number}
export const SAFE_CODES=PAUSE_SAFE;
export interface Transfer {bank:string;account:string;amount:number}
export interface Signal {code:string;title:string;detail:string;source:string}
/** missing: trường quyết định có trong bằng chứng nhưng chưa đọc được đủ, để hỏi lại đúng trường đó. */
export interface Result {level:'unknown'|'low'|'review'|'danger';intervention:Intervention;weight:number;signals:Signal[];candidateAccount?:string;candidateAmount?:number;missing:MissingFact[]}
const fold=(s:string)=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/đ/g,'d');
/** Tách văn bản (kể cả văn bản đọc từ ảnh) thành câu gọn: bỏ ký tự rác đầu/cuối, cắt câu quá dài tại ranh giới từ. */
export function sentences(text:string,max=160):string[]{
 return text.split(/(?<=[.!?…])\s+|\n+/).map(x=>x.replace(/^[^\p{L}\p{N}“"(]+/u,'').replace(/[^\p{L}\p{N}.!?…”")%đ]+$/u,'').replace(/\s+/g,' ').trim())
  .filter(x=>x.length>=4).map(x=>x.length<=max?x:x.slice(0,x.lastIndexOf(' ',max)).replace(/[,;:]$/,'')+'…');
}
/** Câu đòi OTP/mật khẩu hoặc chia sẻ màn hình, chuyển vào "tài khoản an toàn". Câu phủ định hay câu hỏi lại không tính. */
const sensitive=(sentence:string)=>{const f=fold(sentence);return credentialRequest(sentence)||(/chia se man hinh|tai khoan an toan/.test(f)&&!/\b(?:khong|dung|cam|khong bao gio)\b[^.!?]{0,20}(?:chia se man hinh|tai khoan an toan)/.test(f)&&!/\?\s*$/.test(f));};
const levelOf:Record<Intervention,Result['level']>={none:'low',info:'low',verify:'review',pause:'danger'};

export function compareTransfer(t:Transfer,text:string,source='Từ văn bản bạn nhập',r:RecipientStatus|null=null,ctx?:Context):Result{
 const signals:Signal[]=[];const add=(code:string,title:string,detail:string,origin=source)=>signals.push({code,title,detail,source:origin});
 const n=fold(text);
 // Số tài khoản sau nhãn STK hoặc sau mã ngân hàng ("ACB 26384502709"). Số đọc chưa đủ không được đem so (xem missing).
 const accounts=accountsIn(text).filter(a=>!a.unreadable).map(a=>a.digits);
 // Ưu tiên số KHÁC lệnh chuyển, để số cũ ở ảnh hoặc tin trước không che mất yêu cầu đổi tài khoản.
 const entered=t.account.replace(/\D/g,'');const candidateAccount=accounts.find(a=>entered&&a!==entered)??accounts[0];
 // Lấy số tiền đầu tiên đứng ngay sau từ chỉ việc thanh toán.
 // Số tiền kèm nhãn trên phiếu: ưu tiên "còn lại" (đã trừ cọc), rồi khoản phải trả, rồi tổng. Không có nhãn thì dùng cách cũ.
 const labeled=amountsIn(text);const payable=payableAmount(labeled);
 const total=labeled.find(a=>a.role==='total'&&a.value!==null)?.value,deposit=labeled.find(a=>a.role==='deposit'&&a.value!==null)?.value;
 const plain=text.normalize('NFC');const candidateAmount=payable?.value??findAmounts(plain).find(a=>/(?:so tien|thanh toan|chuyen|coc)\s*[:\-]?\s*$/.test(fold(plain.slice(0,a.start))))?.value??undefined;
 if(candidateAccount&&t.account&&candidateAccount!==t.account.replace(/\D/g,''))add('ACCOUNT_MISMATCH','Số tài khoản trong tin nhắn khác số bạn nhập',`Tin nhắn: ${candidateAccount} · Bạn nhập: ${t.account}`,'Đối chiếu giao dịch');
 else if(candidateAccount&&t.account)add('MATCH','Số tài khoản trùng khớp',`Tin nhắn và lệnh chuyển cùng ghi ${candidateAccount}.`,'Đối chiếu giao dịch');
 if(candidateAmount&&t.amount&&candidateAmount!==t.amount){
  const vnd=(v:number)=>v.toLocaleString('vi-VN')+' đ';const diff=Math.abs(t.amount-candidateAmount);
  const why=payable?.role==='remaining'&&total===t.amount&&deposit?`Bạn nhập đúng tổng đơn, chưa trừ ${vnd(deposit)} đã cọc.`:t.amount>candidateAmount?'Bạn nhập nhiều hơn khoản cần trả.':'Bạn nhập ít hơn khoản cần trả; kiểm tra có phải trả cọc hoặc thanh toán một phần.';
  add('AMOUNT_MISMATCH','Số tiền trong bằng chứng khác số bạn nhập',`${payable?`Dòng “${payable.label}”`:'Tin nhắn'}: ${vnd(candidateAmount)} · Bạn nhập: ${vnd(t.amount)} · Lệch ${vnd(diff)}. ${why}`,'Đối chiếu giao dịch');}
 const patterns:[string,string,RegExp][]=[['PRESSURE','Tin nhắn thúc ép chuyển tiền',/chuyen gap|ngay lap tuc|trong \d+ phut|het suat|khoa tai khoan/],['SECRECY','Tin nhắn ngăn bạn xác minh',/dung goi|khong goi|giu bi mat|khong noi voi/],['SENSITIVE','Tin nhắn đòi OTP, mật khẩu hoặc chia sẻ màn hình',/gui otp|cung cap otp|mat khau|chia se man hinh|tai khoan an toan/],['UPFRONT','Tin nhắn yêu cầu trả phí trước',/phi giai ngan|phi mo khoa|phi nhan thuong|phi hoan tien/],['REWARD','Tin nhắn hứa lợi nhuận hoặc hoa hồng',/lai suat cao|loi nhuan dam bao|hoa hong \d+|nhan thuong/],['SWITCH','Tin nhắn yêu cầu đổi tài khoản nhận',/doi tai khoan|tai khoan moi|doi stk/]];
 // Đoạn trích cảnh báo, hướng dẫn phòng chống không phải là yêu cầu chuyển tiền.
 const educational=/canh bao lua dao|huong dan phong chong|vi du lua dao/.test(n);
 // Trích nguyên câu chứa dấu hiệu (so khớp trên từng câu đã bỏ dấu để không lệch vị trí so với văn bản gốc).
 if(!educational)for(const [code,title,re] of patterns){const s=sentences(text).find(x=>code==='SENSITIVE'?sensitive(x):re.test(fold(x)));if(s)add(code,title,`“${s}”`);}
 if(r){
  if(r.flagged)add('RECIPIENT_FLAGGED','Tài khoản nhận có trong danh sách cảnh báo','Website không hiển thị giao dịch của người nhận; chỉ cho biết tài khoản đang bị cảnh báo. Hãy xác minh qua kênh chính thức trước khi chuyển.','Dữ liệu cảnh báo (mô phỏng SIMO)');
  if(r.userReports)add('USER_REPORTED','Có người dùng báo cáo tài khoản này','Báo cáo từ cộng đồng, chưa được xác minh.','Báo cáo cộng đồng');
 }
 for(const c of [...behaviorSignals(ctx?.sender,ctx?.session,ctx?.trusted),...contextSignals(t,ctx,text)])if(!signals.some(s=>s.code===c.code&&s.detail===c.detail))signals.push(c);
 const {intervention,weight}=decide(signals);
 const hasContext=!!ctx?.qr||!!ctx?.sender;
 const level:Result['level']=!text.trim()&&weight===0&&!hasContext?'unknown':levelOf[intervention];
 return {level,intervention,weight,signals,candidateAccount,candidateAmount,missing:missingFacts(text)};
}
export function draftReviewCase(tx:{id:string;time:string;transfer:Transfer;signals:Signal[]}|null,confirmed:boolean,existing:Map<string,unknown>){
 if(!tx||!confirmed||!tx.signals.some(s=>!SAFE_CODES.includes(s.code)))throw Error('Cần giao dịch hoàn tất, tín hiệu và xác nhận.');
 if(existing.has(tx.id))return existing.get(tx.id);
 const result={caseId:`CASE-${tx.id}`,transactionId:tx.id,time:tx.time,amount:tx.transfer.amount,sender:'Ví thử nghiệm',receiver:tx.transfer.bank,account:`******${tx.transfer.account.slice(-4)}`,reasonCodes:tx.signals.map(s=>s.code),senderConfirmed:true,status:'Đã tiếp nhận mô phỏng',receivingStatus:'Chờ đối chiếu mô phỏng'};existing.set(tx.id,result);return result;
}
