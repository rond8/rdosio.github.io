const SU="https://byzdfbsgpycavidwidzr.supabase.co",SB=SU+"/rest/v1",AU=SU+"/auth/v1";
const KEY="sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q";
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let S=ls("hlp.session",null);
const toast=m=>{const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,3200)};
const setS=r=>{S=r&&r.access_token?{access_token:r.access_token,refresh_token:r.refresh_token,expires_at:r.expires_at||Math.floor(Date.now()/1000)+(r.expires_in||3600),uid:r.user.id,email:r.user.email}:null;put("hlp.session",S)};
async function token(){
 if(S&&S.expires_at*1000-Date.now()<6e4){
  try{setS(await call(AU+"/token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:S.refresh_token})},false))}catch(e){setS(null)}
 }
 return S&&S.access_token;
}
async function call(url,opt={},auth=true){
 const h={apikey:KEY,"Content-Type":"application/json",...(opt.headers||{})};
 const t=auth&&await token();if(t)h.Authorization="Bearer "+t;
 const r=await fetch(url,{...opt,headers:h}),x=await r.text();
 if(!r.ok){let m;try{m=JSON.parse(x)}catch(e){}throw new Error((m&&(m.msg||m.message||m.error_description))||x||r.status)}
 return x?JSON.parse(x):null;
}
const api=(p,o)=>call(SB+p,o);
const rpc=(fn,a)=>api("/rpc/"+fn,{method:"POST",body:JSON.stringify(a||{})});