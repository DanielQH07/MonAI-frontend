/** Pure behavioral checks. Ground-truth labels are intentionally not accepted here. */
export interface BehaviorEvent {
 id:string; userId:string; recipientId:string; amount:number; time:string;
}
export interface BehaviorSignal {code:string; detail:string; eventIds:string[]}
export interface BehaviorResult {
 level:'unknown'|'low'|'review'; score:number; signals:BehaviorSignal[];
 baseline:{count:number; medianAmount:number|null; recipientSeen:boolean; recentCount:number};
}
const minute=60000;
export function analyzeBehavior(current:BehaviorEvent,history:BehaviorEvent[]):BehaviorResult {
 const now=Date.parse(current.time);
 if(!Number.isFinite(now)||!Number.isFinite(current.amount)||current.amount<=0)throw Error('Invalid current event');
 // Prevent future/current transactions and other users from leaking into the baseline.
 const past=history.filter(e=>e.userId===current.userId&&e.id!==current.id&&Number.isFinite(Date.parse(e.time))&&Date.parse(e.time)<now&&Date.parse(e.time)>=now-90*86400000&&e.amount>0&&Number.isFinite(e.amount));
 const amounts=past.map(e=>e.amount).sort((a,b)=>a-b);
 const middle=Math.floor(amounts.length/2);
 const median=amounts.length?(amounts.length%2?amounts[middle]:(amounts[middle-1]+amounts[middle])/2):null;
 const seen=past.some(e=>e.recipientId===current.recipientId);
 const recent=past.filter(e=>Date.parse(e.time)>=now-10*minute).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
 const baseline={count:past.length,medianAmount:median,recipientSeen:seen,recentCount:recent.length};
 if(past.length<10)return {level:'unknown',score:0,signals:[],baseline};
 const signals:BehaviorSignal[]=[];let score=0;
 const add=(code:string,weight:number,detail:string,events:BehaviorEvent[]=[])=>{score+=weight;signals.push({code,detail,eventIds:[...events.map(e=>e.id),current.id]});};
 if(!seen)add('NEW_RECIPIENT',1,'Người nhận chưa xuất hiện trong lịch sử 90 ngày của người gửi.');
 if(median!==null&&current.amount>=2000000&&current.amount>=4*median)add('AMOUNT_SPIKE',2,`Số tiền ${current.amount} VND bằng ${(current.amount/median).toFixed(1)} lần trung vị ${median} VND của ${past.length} giao dịch trước đó.`);
 if(recent.length>=2)add('TRANSFER_BURST',2,`${recent.length+1} giao dịch trong cửa sổ 10 phút, tính cả lệnh hiện tại.`,recent);
 const same=recent.filter(e=>e.recipientId===current.recipientId);
 if(same.length>=2){const last=same.slice(-2);if(last[1].amount>=last[0].amount*2&&current.amount>=last[1].amount*2)add('ESCALATING_PAYMENTS',1,'Ba khoản liên tiếp tới cùng người nhận tăng ít nhất gấp đôi.',last);}
 const localHour=(new Date(now).getUTCHours()+7)%24;
 const historicalNight=past.filter(e=>{const h=(new Date(e.time).getUTCHours()+7)%24;return h<5;}).length/past.length;
 if(localHour<5&&historicalNight<0.1)add('UNUSUAL_HOUR',1,'Chuyển lúc 00–05 giờ Việt Nam trong khi dưới 10% lịch sử nằm ở khung giờ này.');
 // A new recipient or a night-time transfer alone must not trigger a warning.
 return {level:score>=3?'review':'low',score,signals,baseline};
}
