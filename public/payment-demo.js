'use strict';
const el=id=>document.getElementById(id);
const money=n=>'₹'+(n/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const today=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata'}).format(new Date());
const month=today.slice(6)+'-'+today.slice(3,5);
const seen=new Map();
let sum=0, draft=null;
function clearDraft(){
  draft=null;
  el('confirm').hidden=true;
  el('result').textContent='';
}
el('sms').oninput=clearDraft;
for(const [name,value,id] of [['₹100',100,1],['₹1',1,2],['₹20',20,3],['Repeat ₹20',20,3],['Failed',20,4]]){
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>{
    clearDraft();
    el('sms').value=(id===4?'Failed: ':'')+'Paid ₹'+value+' to Tea Shop via UPI on '+today+' 09:30 Ref '+(100000000000+id);
  };
  el('samples').append(button);
}
el('review').onclick=()=>{
  clearDraft();
  const p=JSON.parse(paymentPreview(el('sms').value));
  el('sms').value='';
  let message;
  if(!p) message='No supported payment found.';
  else if(p.refund) message='Review the original expense before correcting a refund.';
  else if(!p.ref || !p.date) message='Check the date and reference. This demo requires both.';
  else if(seen.has(p.ref)) message=seen.get(p.ref)===p.date+p.label?'Already imported.':'Conflicting reference. Review required.';
  else if(!p.date.startsWith(month)) message='Outside this demo month. Current spending is unchanged.';
  else {
    draft=p;
    message=['Personal',p.label,p.merchant,p.date].filter(Boolean).join(' · ');
    el('confirm').hidden=false;
  }
  el('result').textContent=message;
};
el('confirm').onclick=()=>{
  if(!draft)return;
  seen.set(draft.ref,draft.date+draft.label);
  sum+=draft.amount;
  clearDraft();
  el('total').textContent=money(sum);
  const over=money(sum-10000);
  el('banner').textContent=sum>10000?over+' over budget · Balance −'+over:sum===10000?'Limit reached · ₹0 left':'';
  el('result').textContent='Added to the demo.';
};
el('reset').onclick=()=>location.reload();
