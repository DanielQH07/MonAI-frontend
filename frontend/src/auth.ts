// Đăng nhập, đăng ký và thông tin tài khoản (số dư mô phỏng). Mở bằng #dang-nhap hoặc #dang-ky.
export interface Me {name:string;identifier:string;balance:number;createdAt:string;consentAnomaly:boolean;historyCount:number}
let me:Me|null=null;
export const getMe=()=>me;
export function setMe(v:Me|null){me=v;document.dispatchEvent(new CustomEvent('me-changed'));}
export async function loadMe(){try{const r=await fetch('/api/me',{credentials:'same-origin'});setMe(r.ok?(await r.json()).user:null);}catch{setMe(null);}return me;}
export async function setConsent(on:boolean){const r=await fetch('/api/me/consent',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consentAnomaly:on})});if(!r.ok)throw Error();setMe((await r.json()).user);}
export async function logout(){try{await fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});}catch{}setMe(null);}

const eye='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const shield='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/></svg>';
const pw=(id:string,label:string,ac:string)=>`<label for="${id}">${label}</label><div class="au-pw"><input id="${id}" type="password" autocomplete="${ac}" required minlength="8" maxlength="128"><button type="button" class="au-eye" data-for="${id}" aria-label="Hiện mật khẩu" aria-pressed="false">${eye}</button></div><p class="field-error" id="${id}-error" role="alert" hidden></p>`;

export function authHtml(){return `<div class="au" id="auth" hidden>
<div class="au-card">
 <a class="au-brand" href="#"><span class="app-icon">${shield}</span><span><small>BẢN MÔ PHỎNG ĐỘC LẬP</small><b>Kiểm tra chuyển tiền</b></span></a>
 <div class="au-tabs" role="tablist" aria-label="Đăng nhập hoặc tạo tài khoản"><a role="tab" id="tab-login" href="#dang-nhap" aria-selected="true">Đăng nhập</a><a role="tab" id="tab-register" href="#dang-ky" aria-selected="false">Tạo tài khoản</a></div>

 <form id="login-form" class="au-form" novalidate aria-labelledby="tab-login">
  <h1>Chào mừng trở lại</h1><p class="au-sub">Đăng nhập để kiểm tra người nhận trước khi chuyển tiền.</p>
  <label for="login-id">Email hoặc số điện thoại</label><input id="login-id" type="text" inputmode="email" autocomplete="username" required maxlength="254" placeholder="VD: ten@gmail.com hoặc 0912345678"><p class="field-error" id="login-id-error" role="alert" hidden></p>
  ${pw('login-pw','Mật khẩu','current-password')}
  <p class="field-error au-form-error" id="login-error" role="alert" hidden></p>
  <button class="primary au-submit" type="submit">Đăng nhập</button>
  <p class="au-switch">Chưa có tài khoản? <a href="#dang-ky">Tạo tài khoản</a></p>
  <div class="au-demo"><b>Tài khoản dùng thử</b><span>Xem nhanh ứng dụng mà không cần tạo tài khoản.</span><button type="button" class="text-button" id="fill-demo">Dùng tài khoản thử</button></div>
 </form>

 <form id="register-form" class="au-form" novalidate hidden aria-labelledby="tab-register">
  <h1>Tạo tài khoản</h1><p class="au-sub">Tài khoản ví mô phỏng, có sẵn số dư để thử. Không liên kết ngân hàng thật.</p>
  <label for="reg-name">Họ và tên</label><input id="reg-name" type="text" autocomplete="name" required maxlength="60" placeholder="VD: Nguyễn Văn An"><p class="field-error" id="reg-name-error" role="alert" hidden></p>
  <label for="reg-id">Email hoặc số điện thoại</label><input id="reg-id" type="text" inputmode="email" autocomplete="username" required maxlength="254" placeholder="VD: ten@gmail.com hoặc 0912345678"><p class="field-error" id="reg-id-error" role="alert" hidden></p>
  ${pw('reg-pw','Mật khẩu','new-password')}<p class="au-hint" id="reg-pw-hint">Ít nhất 8 ký tự, có cả chữ và số.</p>
  ${pw('reg-pw2','Nhập lại mật khẩu','new-password')}
  <label class="au-agree"><input type="checkbox" id="reg-agree"> <span>Tôi đồng ý với <a href="#trang/dieu-khoan">Điều khoản sử dụng</a> và <a href="#trang/bao-mat">Chính sách bảo vệ dữ liệu cá nhân</a>.</span></label><p class="field-error" id="reg-agree-error" role="alert" hidden></p>
  <label class="au-agree"><input type="checkbox" id="reg-consent"> <span>Cho phép dùng lịch sử chuyển tiền trong ứng dụng để phát hiện giao dịch khác thường. Không bắt buộc. Có thể rút lại sự đồng ý theo hướng dẫn trong <a href="#trang/bao-mat">Chính sách bảo vệ dữ liệu cá nhân</a>.</span></label>
  <p class="field-error au-form-error" id="register-error" role="alert" hidden></p>
  <button class="primary au-submit" type="submit">Tạo tài khoản</button>
  <p class="au-switch">Đã có tài khoản? <a href="#dang-nhap">Đăng nhập</a></p>
 </form>
 <p class="au-foot">Không bao giờ nhập mật khẩu ngân hàng hay mã OTP vào đây. Đây là tài khoản riêng của ứng dụng mô phỏng.</p>
</div></div>`;}

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const err=(id:string,msg:string)=>{const e=$(id+'-error');if(!e)return;e.textContent=msg;e.hidden=!msg;$(id)?.setAttribute('aria-invalid',String(!!msg));};
const idOk=(v:string)=>/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(v.trim())||/^(\+?84|0)[35789]\d{8}$/.test(v.replace(/[\s.-]/g,''));

export function showAuthTab(register:boolean){$('login-form').hidden=register;$('register-form').hidden=!register;$('tab-login').setAttribute('aria-selected',String(!register));$('tab-register').setAttribute('aria-selected',String(register));
 document.title=(register?'Tạo tài khoản':'Đăng nhập')+' · Kiểm tra chuyển tiền';setTimeout(()=>$(register?'reg-name':'login-id').focus({preventScroll:true}),0);}

export function initAuth(onDone:()=>void){
 document.querySelectorAll<HTMLButtonElement>('.au-eye').forEach(b=>b.onclick=()=>{const i=$<HTMLInputElement>(b.dataset.for!);const show=i.type==='password';i.type=show?'text':'password';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ẩn mật khẩu':'Hiện mật khẩu');});
 $('fill-demo').onclick=()=>{$<HTMLInputElement>('login-id').value='demo@kiemtra.vn';$<HTMLInputElement>('login-pw').value='Demo@2026';};
 const submit=async(form:HTMLFormElement,url:string,body:object,formErr:string)=>{const btn=form.querySelector<HTMLButtonElement>('.au-submit')!;const label=btn.textContent;btn.disabled=true;btn.textContent='Đang xử lý…';err(formErr,'');
  try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   if(r.status===404||!(r.headers.get('content-type')||'').includes('application/json')){err(formErr,'Máy chủ đang chạy phiên bản cũ, chưa có chức năng đăng nhập. Hãy tắt và chạy lại npm run dev.');return;}
   const d=await r.json();
   if(!r.ok){if(d.field){const map:Record<string,string>={name:'reg-name',identifier:'reg-id',password:'reg-pw'};err(map[d.field]||formErr,d.error);}else err(formErr,d.error||'Không thực hiện được. Thử lại.');return;}
   setMe(d.user);form.reset();onDone();}
  catch{err(formErr,'Không kết nối được máy chủ. Thử lại.');}finally{btn.disabled=false;btn.textContent=label;}};
 $<HTMLFormElement>('login-form').onsubmit=e=>{e.preventDefault();const id=$<HTMLInputElement>('login-id').value,p=$<HTMLInputElement>('login-pw').value;
  err('login-id',id.trim()?(idOk(id)?'':'Email hoặc số điện thoại chưa đúng định dạng.'):'Nhập email hoặc số điện thoại.');err('login-pw',p?'':'Nhập mật khẩu.');
  if(!id.trim()||!idOk(id)||!p)return;void submit(e.target as HTMLFormElement,'/api/auth/login',{identifier:id,password:p},'login');};
 $<HTMLFormElement>('register-form').onsubmit=e=>{e.preventDefault();const n=$<HTMLInputElement>('reg-name').value.trim(),id=$<HTMLInputElement>('reg-id').value,p=$<HTMLInputElement>('reg-pw').value,p2=$<HTMLInputElement>('reg-pw2').value,ok=$<HTMLInputElement>('reg-agree').checked;
  const e1=n.length<2?'Nhập họ và tên.':'',e2=!id.trim()?'Nhập email hoặc số điện thoại.':idOk(id)?'':'Nhập email hoặc số điện thoại Việt Nam hợp lệ.',e3=p.length<8||!/[A-Za-z]/.test(p)||!/\d/.test(p)?'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số.':'',e4=p2!==p?'Mật khẩu nhập lại không khớp.':'',e5=ok?'':'Bạn cần đồng ý với điều khoản để tạo tài khoản.';
  err('reg-name',e1);err('reg-id',e2);err('reg-pw',e3);err('reg-pw2',e4);err('reg-agree',e5);
  if(e1||e2||e3||e4||e5){document.querySelector<HTMLElement>('#register-form [aria-invalid="true"]')?.focus();return;}
  void submit(e.target as HTMLFormElement,'/api/auth/register',{name:n,identifier:id,password:p,consentAnomaly:$<HTMLInputElement>('reg-consent').checked},'register');};
}
