const SU="https://byzdfbsgpycavidwidzr.supabase.co",SB=SU+"/rest/v1",AU=SU+"/auth/v1";
const KEY="sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q";
const CATS={respondent:["Testers & respondents","var(--c-respondent)"],team:["Teammates","var(--c-team)"],bug:["Debug help","var(--c-bug)"],review:["Code review","var(--c-review)"],tutor:["Tutors & mentors","var(--c-tutor)"],rrl:["RRL & papers","var(--c-rrl)"],scholarship:["Scholarships & internships","var(--c-scholarship)"],volunteer:["Volunteers","var(--c-volunteer)"],other:["Other","var(--c-other)"]};
const COLS="id,user_id,cat,title,descr,school,due,contact,link,location,done,views,created_at,profiles!posts_user_id_fkey(name,avatar,color),likes(count),helps(user_id,thanked,profiles!helps_user_id_fkey(name,avatar)),comments(id,user_id,parent_id,body,created_at,profiles!comments_user_id_fkey(name,avatar))";
const POST_COST=10;
const AVS=["📚","✏️","🎓","🧪","💻","🩺","⚖️","🎨","🌱","🚀","🦉","☕"];
const COLORS=["#1f3a8a","#0f766e","#7c3aed","#be185d","#b45309","#166534"];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=d=>new Date(d+"T00:00:00").toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"});
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return u}};
const ago=d=>{const m=(Date.now()-new Date(d))/6e4;return m<60?Math.max(1,Math.round(m))+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago"};
function link(c){const m=c.match(/https?:\/\/\S+/);if(m)return m[0];const e=c.match(/[\w.+-]+@[\w-]+\.[\w.]+/);return e?"mailto:"+e[0]:null}
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let S=ls("hlp.session",null),me=null,liked=new Set(),reported=new Set(),posts=[],cat="all",q="",loc="all",view="board",mode="in",pname="",pav,pcol;
const openC=new Set();
const toast=m=>{const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,3200)};
const setS=r=>{S=r&&r.access_token?{access_token:r.access_token,refresh_token:r.refresh_token,expires_at:r.expires_at||Math.floor(Date.now()/1000)+(r.expires_in||3600),uid:r.user.id,email:r.user.email}:null;put("hlp.session",S)};
async function token(){
 if(S&&S.expires_at*1000-Date.now()<6e4){
  try{setS(await call(AU+"/token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:S.refresh_token})},false))}catch(e){setS(null);me=null}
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
const MIN={headers:{Prefer:"return=minimal"}};
function status(t){$("status").textContent=t;$("status").hidden=!t}

function skin(){
 const r=document.documentElement;
 if(me&&me.theme!=="auto")r.dataset.theme=me.theme;else r.removeAttribute("data-theme");
 if(me&&me.color){r.style.setProperty("--brand",me.color);r.style.setProperty("--brandink","#fff")}
 else{r.style.removeProperty("--brand");r.style.removeProperty("--brandink")}
}
async function loadMe(){
 if(!S){me=null;liked=new Set();skin();return}
 try{
  const get=()=>api("/profiles?select=*&id=eq."+S.uid);
  let r=await get();
  if(!r.length){await api("/profiles",{method:"POST",...MIN,body:JSON.stringify({id:S.uid,name:pname||S.email.split("@")[0].slice(0,30)})}).catch(e=>console.warn("profile create:",e.message));r=await get()}
  me=r[0];
  liked=new Set((await api("/likes?select=post_id&user_id=eq."+S.uid)).map(x=>x.post_id));
  try{reported=new Set((await api("/reports?select=post_id&user_id=eq."+S.uid)).map(x=>x.post_id))}catch(e){}
  try{isAdmin=(await api("/rpc/is_admin",{method:"POST",body:"{}"}))===true}catch(e){}
 }catch(e){console.error(e)}
 skin();
}
function acct(){
 $("acct").innerHTML=me?`<button class="who" data-a="profile"><span class="av" style="background:${esc(me.color)}">${esc(me.avatar)}</span><span><b>${esc(me.name)}</b><small>⭐ ${me.points||0} points · Edit profile</small></span></button>`:`<button class="ghost login" data-a="login">Log in or sign up</button>`;
}
const skel=n=>Array.from({length:n},()=>'<div class="card skel"><i></i><i></i><i></i></div>').join("");
async function refreshPts(){
 if(!S||!me)return;
 try{const r=await api("/profiles?select=points&id=eq."+S.uid);if(r[0]){me.points=r[0].points;acct()}}catch(e){}
}
async function bonus(){
 if(!S||!me)return;
 try{const n=await api("/rpc/claim_bonus",{method:"POST",body:"{}"});if(n>0)toast(n>=20?"Welcome! You earned "+n+" points.":"Daily bonus: +"+n+" points.")}catch(e){console.error(e)}
 await refreshPts();
}
async function load(){
 status("");if(!posts.length)$("list").innerHTML=skel(6);
 try{posts=await api("/posts?select="+COLS+"&order=created_at.desc&limit=200&comments.order=created_at.asc");status("")}
 catch(e){console.error(e);status("Could not load posts. Run supabase-setup-v2.sql in your Supabase SQL Editor, then refresh.")}
 render();
}

const lk=p=>p.likes&&p.likes[0]?p.likes[0].count:0;
const due=d=>d?new Date(d).getTime():9e15;
const SORTS={new:(a,b)=>new Date(b.created_at)-new Date(a.created_at),liked:(a,b)=>lk(b)-lk(a),viewed:(a,b)=>(b.views||0)-(a.views||0),soon:(a,b)=>due(a.due)-due(b.due)};
const cbox=p=>{
 const all=p.comments||[],tops=all.filter(c=>!c.parent_id),rt=replyTo&&replyTo.pid===p.id?replyTo:null;
 const nm=c=>esc((c.profiles||{}).name||"Student");
 const who=c=>esc((c.profiles||{}).avatar||"📚")+" "+nm(c);
 const one=(c,top,tag)=>`<p class="cm"><b>${who(c)}:</b> ${esc(c.body)} <button class="lnk" data-a="reply" data-id="${p.id}" data-c="${top}" data-t="${tag}" data-n="${nm(c)}">Reply</button></p>`;
 const list=tops.map(c=>{const ks=all.filter(k=>k.parent_id===c.id);return one(c,c.id,0)+(ks.length?`<div class="replies">${ks.map(k=>one(k,c.id,1)).join("")}</div>`:"")}).join("");
 return `<div class="cbox">${list||`<p class="cm">No comments yet.</p>`}<div class="cin"><input data-i="${p.id}" maxlength="${rt&&rt.tag?160:200}" placeholder="${rt?"Reply to "+esc(rt.n):S?"Write a comment":"Log in to comment"}" aria-label="Comment"><button class="primary" data-a="send" data-id="${p.id}">${rt?"Reply":"Send"}</button></div>${rt?`<button class="lnk" data-a="creply" data-id="${p.id}">Cancel reply</button>`:""}</div>`;
};
const helpers=(p,own)=>{
 const hs=p.helps||[];if(!hs.length)return "";
 return `<div class="helpers"><span>${hs.length} helping</span>${own?hs.map(h=>`<span class="chip">${esc((h.profiles||{}).avatar||"📚")} ${esc((h.profiles||{}).name||"Student")} ${h.thanked?"· thanked":`<button class="ghost" data-a="thank" data-id="${p.id}" data-h="${h.user_id}">Thank (+5)</button>`}</span>`).join(""):""}</div>`;
};
const card=p=>{
 const l=link(p.contact),own=S&&p.user_id===S.uid,pr=p.profiles||{},n=(p.comments||[]).length,on=liked.has(p.id),hs=p.helps||[],helped=S&&hs.some(h=>h.user_id===S.uid),dl=p.due?(new Date(p.due+"T23:59:59")-Date.now())/864e5:null,isNew=(Date.now()-new Date(p.created_at))/36e5<24,soon=!p.done&&dl!==null&&dl>=0&&dl<=3;
 return `<article class="card ${p.done?"done":""}" data-pid="${p.id}" style="--cc:${(CATS[p.cat]||CATS.other)[1]}">
  ${p.done?'<div class="stamp">FILLED</div>':""}<div class="kind">${(CATS[p.cat]||CATS.other)[0]}${isNew?'<span class="badge">New</span>':""}${soon?'<span class="badge warn">Due soon</span>':""}</div>
  <h3>${esc(p.title)}</h3>
  <div class="by"><span class="av" style="background:${esc(pr.color||"#1f3a8a")}">${esc(pr.avatar||"📚")}</span><span><a class="alink" href="user.html?id=${p.user_id}">${esc(pr.name||"Student")}</a> · ${ago(p.created_at)}</span></div>
  <p>${esc(p.descr)}</p>
  <div class="meta"><b>${esc(p.school||"Student")}</b> · ${esc(p.location||"Online")}${p.due?` · Deadline ${fmt(p.due)}`:""}</div>
  <div class="meta">Contact: ${esc(p.contact)} · ${p.views||0} view${p.views===1?"":"s"}</div>
  ${p.link?`<a class="plink" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Open link: ${esc(host(p.link))}</a>`:""}
  <div class="row">
   ${l?`<button class="contact" data-a="open" data-u="${esc(l)}">Contact</button>`:""}
   ${own?"":`<button class="help" data-a="help" data-id="${p.id}"${helped?" disabled":""}>${helped?"Helping ✓":"I can help (+1)"}</button>`}
   <button class="ghost like ${on?"on":""}" data-a="like" data-id="${p.id}" aria-pressed="${on}" aria-label="Like">♥ ${lk(p)}</button>
   <button class="ghost" data-a="cm" data-id="${p.id}">Comments (${n})</button>
   ${own?"":`<button class="ghost" data-a="report" data-id="${p.id}"${reported.has(p.id)?" disabled":""}>${reported.has(p.id)?"Reported":"Report"}</button>`}
   ${own?`<button class="ghost" data-a="done" data-id="${p.id}">${p.done?"Reopen":"Mark as filled"}</button><button class="ghost" data-a="del" data-id="${p.id}">Delete</button>`:""}
  </div>
  ${helpers(p,own)}${openC.has(p.id)?cbox(p):""}</article>`;
};
function tabs(){
 const mineN=S?posts.filter(p=>p.user_id===S.uid).length:0,n=k=>posts.filter(p=>k==="all"||p.cat===k).length,b=view==="board";
 const L=(k,t,c)=>`<button class="slink" data-k="${k}" aria-pressed="${b&&cat===k}"><em><i class="dot" style="background:${CATS[k]?CATS[k][1]:"var(--ink)"}"></i>${t}</em><span>${c}</span></button>`;
 $("snav").innerHTML=L("all","Help board",n("all"))+(S?L("mine","My posts",mineN):"")+Object.entries(CATS).map(([k,v])=>L(k,v[0],n(k))).join("")+`<hr>${S?`<a class="slink" href="user.html?id=${S.uid}"><em>🙋 My page</em></a><button class="slink" data-v="nt" aria-pressed="${view==="nt"}"><em>🔔 Notifications</em>${unread?`<span class="ubadge">${unread}</span>`:""}</button>`:""}${isAdmin?`<a class="slink" href="admin.html"><em>🛠 Admin</em></a>`:""}<a class="slink" href="ide.html"><em>⌨️ Code playground</em></a><a class="slink" href="helptudyante.html"><em>📓 General version</em></a><button class="slink" data-v="lb" aria-pressed="${view==="lb"}"><em>🏆 Leaderboard</em></button><button class="slink" data-v="res" aria-pressed="${view==="res"}">Sites by course</button><button class="slink" data-v="tools" aria-pressed="${view==="tools"}">Student tools</button><a class="slink" href="gwa.html">GWA calculator</a>`;
}
function render(){
 tabs();setTimeout(watch);
 const Ls=[...new Set(posts.map(p=>p.location).filter(Boolean))].sort();
 $("loc").innerHTML='<option value="all">All locations</option>'+Ls.map(x=>`<option${x===loc?" selected":""}>${esc(x)}</option>`).join("");
 $("stats").innerHTML=`<span>${posts.length} requests</span><span>${posts.filter(p=>!p.done).length} still open</span><span>${Ls.length} places</span>${visits!=null?`<span>${visits} visits</span>`:""}`;
 const t=q.toLowerCase();
 const rows=posts.filter(p=>(cat==="all"||(cat==="mine"?S&&p.user_id===S.uid:p.cat===cat))&&(loc==="all"||p.location===loc)&&(!t||(p.title+p.descr+(p.school||"")+(p.location||"")).toLowerCase().includes(t))).sort(SORTS[sort]);
 $("list").innerHTML=rows.length?rows.map(card).join(""):`<div class="empty"><b>Nothing pinned here yet.</b><br>Post a request and it will show up on this board.</div>`;
}

const need=()=>{if(S)return true;openAuth("in");toast("Log in to do that.");return false};
const closeSide=()=>{$("side").classList.remove("open");$("scrim").hidden=true};
function setView(v){view=v;$("board").hidden=v!=="board";$("res").hidden=v!=="res";$("tools").hidden=v!=="tools";$("lb").hidden=v!=="lb";$("nt").hidden=v!=="nt";$("fab").hidden=v!=="board";$("bar").hidden=v!=="board";$("stats").hidden=v!=="board";if(v==="res"){renderRes();tabs()}else if(v==="tools")tabs();else if(v==="lb"){tabs();loadLb()}else if(v==="nt"){tabs();loadNts()}else render();closeSide();scrollTo(0,0)}
function openPost(){if(!need())return;closeSide();if(me&&me.points<POST_COST){toast("You need "+POST_COST+" points to post. Help other students to earn more.");return}$("postnote").textContent="Posting costs "+POST_COST+" points. You have "+(me?me.points:0)+".";$("err").textContent="";if(me){if(!$("school").value)$("school").value=me.school||"";if(!$("location").value)$("location").value=me.location||""}$("dlg").showModal()}
function openAuth(m){mode=m;authUI();$("aerr").textContent="";$("adlg").showModal()}
function authUI(){const up=mode==="up";$("aname").hidden=!up;$("atitle").textContent=up?"Create your account":"Welcome back";$("asub").textContent=up?"Have an account? Log in":"New here? Sign up";$("abtn").textContent=up?"Sign up":"Log in"}
function pick(){
 $("pav").innerHTML=AVS.map(x=>`<button type="button" data-av="${x}" aria-pressed="${x===pav}">${x}</button>`).join("");
 $("pcol").innerHTML=COLORS.map(x=>`<button type="button" class="sw" data-col="${x}" style="background:${x}" aria-label="Color ${x}" aria-pressed="${x===pcol}"></button>`).join("");
}
function openProfile(){
 if(!me)return;
 const v=(i,x)=>$(i).value=x||"";
 v("pname",me.name);v("pschool",me.school);v("pcourse",me.course);v("ploc",me.location);v("pbio",me.bio);v("ptheme",me.theme);
 pav=me.avatar;pcol=me.color;pick();$("perr").textContent="";$("pdlg").showModal();
}

$("cat").innerHTML=Object.entries(CATS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join("");
$("snav").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.k){cat=b.dataset.k;setView("board")}else if(b.dataset.v)setView(b.dataset.v)};
$("acct").onclick=e=>{const b=e.target.closest("button");if(!b)return;closeSide();b.dataset.a==="login"?openAuth("in"):openProfile()};
$("burger").onclick=()=>{$("side").classList.add("open");$("scrim").hidden=false};
$("scrim").onclick=closeSide;
$("newBtn").onclick=openPost;$("sPost").onclick=openPost;$("fab").onclick=openPost;
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSide()});
setInterval(()=>{if(S&&!document.hidden)loadNts()},60000);
addEventListener("hashchange",()=>hashPost());
$("q").oninput=e=>{q=e.target.value;render()};
$("loc").onchange=e=>{loc=e.target.value;render()};
$("sort").onchange=e=>{sort=e.target.value;render()};
$("cancel").onclick=()=>$("dlg").close();
$("acancel").onclick=()=>$("adlg").close();
$("pcancel").onclick=()=>$("pdlg").close();
$("aswitch").onclick=()=>{mode=mode==="up"?"in":"up";authUI()};
$("pav").onclick=e=>{const b=e.target.closest("[data-av]");if(b){pav=b.dataset.av;pick()}};
$("pcol").onclick=e=>{const b=e.target.closest("[data-col]");if(b){pcol=b.dataset.col;pick()}};
$("list").onkeydown=e=>{if(e.key==="Enter"&&e.target.dataset.i){e.preventDefault();e.target.closest(".cbox").querySelector('[data-a="send"]').click()}};
$("list").onclick=async e=>{
 const b=e.target.closest("button");if(!b)return;
 const a=b.dataset.a,id=b.dataset.id,p=posts.find(x=>x.id===id);
 try{
  if(a==="open")window.open(b.dataset.u,"_blank","noopener");
  else if(a==="cm"){openC.has(id)?openC.delete(id):openC.add(id);render()}
  else if(a==="like"){
   if(!need())return;
   const on=liked.has(id),c=lk(p);
   on?liked.delete(id):liked.add(id);p.likes=[{count:Math.max(0,c+(on?-1:1))}];render();
   if(on)await api("/likes?post_id=eq."+id+"&user_id=eq."+S.uid,{method:"DELETE"});
   else await api("/likes",{method:"POST",...MIN,body:JSON.stringify({post_id:id})});
  }
  else if(a==="done"){await api("/posts?id=eq."+id,{method:"PATCH",...MIN,body:JSON.stringify({done:!p.done})});p.done=!p.done;render()}
  else if(a==="del"&&confirm("Delete this post?")){await api("/posts?id=eq."+id,{method:"DELETE"});posts=posts.filter(x=>x.id!==id);render();toast("Post deleted.")}
  else if(a==="report"){if(!need())return;openReport(id)}
  else if(a==="help"){
   if(!need())return;
   await api("/rpc/offer_help",{method:"POST",body:JSON.stringify({pid:id})});
   (p.helps=p.helps||[]).push({user_id:S.uid,thanked:false,profiles:{name:me?me.name:"Student",avatar:me?me.avatar:"📚"}});
   render();toast("Thanks for helping! +1 point");refreshPts();
  }
  else if(a==="thank"){
   await api("/rpc/thank_helper",{method:"POST",body:JSON.stringify({pid:id,helper:b.dataset.h})});
   const h=(p.helps||[]).find(x=>x.user_id===b.dataset.h);if(h)h.thanked=true;
   render();toast("Thanks sent. They earned 5 points.");
  }
  else if(a==="reply"){
   if(!need())return;
   replyTo={pid:id,top:b.dataset.c,n:b.dataset.n,tag:b.dataset.t==="1"};openC.add(id);render();
   const i=document.querySelector('[data-i="'+id+'"]');if(i)i.focus();
  }
  else if(a==="creply"){replyTo=null;render()}
  else if(a==="send"){
   if(!need())return;
   const raw=b.closest(".cbox").querySelector("[data-i]").value.trim();if(!raw)return;
   const rt=replyTo&&replyTo.pid===id?replyTo:null,body=((rt&&rt.tag?"@"+rt.n+" ":"")+raw).slice(0,200);
   b.disabled=true;
   const cid=crypto.randomUUID(),par=rt?rt.top:null;
   await api("/comments",{method:"POST",...MIN,body:JSON.stringify({id:cid,post_id:id,parent_id:par,body})});
   replyTo=null;(p.comments=p.comments||[]).push({id:cid,parent_id:par,body,user_id:S.uid,profiles:{name:me?me.name:"Student",avatar:me?me.avatar:"📚"}});render();
  }
 }catch(err){console.error(err);toast(/duplicate/i.test(err.message)?"You already did that.":err.message||"Something went wrong.");load()}
};

$("f").onsubmit=async e=>{
 e.preventDefault();
 const v=i=>$(i).value.trim();
 if(!v("title")||!v("desc")||!v("contact")){$("err").textContent="Add a title, details, and a way to reach you.";return}
 if(v("plink")&&!/^https?:\/\//i.test(v("plink"))){$("err").textContent="The link must start with http:// or https://";return}
 const btn=$("f").querySelector("[type=submit]");btn.disabled=true;
 try{
  await api("/posts",{method:"POST",...MIN,body:JSON.stringify({cat:v("cat"),title:v("title"),descr:v("desc"),school:v("school")||null,due:v("due")||null,contact:v("contact"),link:v("plink")||null,location:v("location")||"Online"})});
  $("f").reset();$("dlg").close();cat="all";await load();refreshPts();toast("Posted to the board.");
 }catch(err){console.error(err);$("err").textContent=err.message||"Could not publish."}
 btn.disabled=false;
};
$("af").onsubmit=async e=>{
 e.preventDefault();
 const em=$("aemail").value.trim(),pw=$("apass").value,up=mode==="up";
 if(!em||pw.length<6){$("aerr").textContent="Enter your email and a password of at least 6 characters.";return}
 $("abtn").disabled=true;
 try{
  let r;
  if(up){
   pname=$("anm").value.trim().slice(0,30);
   r=await call(AU+"/signup",{method:"POST",body:JSON.stringify({email:em,password:pw})},false);
   if(!r.access_token){$("aerr").textContent="Check your email to confirm your account, then log in.";return}
  }else r=await call(AU+"/token?grant_type=password",{method:"POST",body:JSON.stringify({email:em,password:pw})},false);
  setS(r);await loadMe();acct();await bonus();loadNts();$("adlg").close();$("af").reset();await load();
 }catch(err){$("aerr").textContent=err.message}
 finally{$("abtn").disabled=false}
};
$("pf").onsubmit=async e=>{
 e.preventDefault();
 const v=i=>$(i).value.trim();
 if(!v("pname")){$("perr").textContent="Add a display name.";return}
 const row={name:v("pname"),avatar:pav,color:pcol,school:v("pschool")||null,course:v("pcourse")||null,location:v("ploc")||null,bio:v("pbio")||null,theme:$("ptheme").value};
 try{
  await api("/profiles?id=eq."+S.uid,{method:"PATCH",...MIN,body:JSON.stringify({...row,updated_at:new Date().toISOString()})});
  Object.assign(me,row);skin();acct();$("pdlg").close();toast("Profile saved.");await load();
 }catch(err){$("perr").textContent=err.message}
};
$("logout").onclick=async()=>{
 try{await call(AU+"/logout",{method:"POST"})}catch(e){}
 setS(null);me=null;liked=new Set();reported=new Set();isAdmin=false;nts=[];unread=0;skin();acct();$("pdlg").close();if(cat==="mine")cat="all";toast("Logged out.");await load();
};

(function(){
 let mode="focus",left=1500,t=null,end=0;
 const fm=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
 const show=()=>{$("pt").textContent=fm(left);$("pmode").textContent=mode==="focus"?"Focus for 25 minutes.":"Break for 5 minutes."};
 const stop=()=>{clearInterval(t);t=null;$("pgo").textContent="Start"};
 $("pgo").onclick=()=>{
  if(t){stop();return}
  end=Date.now()+left*1000;$("pgo").textContent="Pause";
  t=setInterval(()=>{
   left=Math.max(0,Math.ceil((end-Date.now())/1000));
   if(left===0){stop();toast(mode==="focus"?"Focus time done. Take a 5-minute break.":"Break over. Back to studying!");mode=mode==="focus"?"break":"focus";left=mode==="focus"?1500:300}
   show();
  },500);
 };
 $("prs").onclick=()=>{stop();mode="focus";left=1500;show()};
 show();
 const sl=()=>{const N=+$("sN").value,e=+$("sE").value/100;$("sOut").textContent=N>0&&e>0&&e<1?"Sample size: "+Math.ceil(N/(1+N*e*e)):"Enter your population and margin of error."};
 $("sN").oninput=$("sE").oninput=sl;sl();
 const gr=()=>{let sw=0,w=0;document.querySelectorAll("#gRows .trow").forEach(r=>{const [a,b]=r.querySelectorAll("input"),x=parseFloat(a.value),y=parseFloat(b.value);if(!isNaN(x)&&y>0){sw+=x*y;w+=y}});$("gOut").textContent=w?"Average: "+(sw/w).toFixed(2)+" (weights add up to "+w+"%)":"Add scores and weights."};
 const addRow=()=>{const d=document.createElement("div");d.className="trow";d.innerHTML='<input type="number" step="any" placeholder="Score" aria-label="Score"><input type="number" step="any" placeholder="Weight %" aria-label="Weight percent"><button type="button" class="ghost" aria-label="Remove row">✕</button>';d.querySelector("button").onclick=()=>{d.remove();gr()};d.oninput=gr;$("gRows").appendChild(d)};
 $("gAdd").onclick=addRow;for(let i=0;i<3;i++)addRow();gr();
 $("wTxt").oninput=e=>{const v=e.target.value,t=v.trim(),w=t?t.split(/\s+/).length:0,s=t?(t.match(/[.!?]+(\s|$)/g)||[]).length||1:0;$("wOut").textContent=w+" words · "+v.length+" characters · "+s+" sentences · "+(w?Math.max(1,Math.round(w/200)):0)+" min read"};
})();
async function loadNts(){
 if(!S){nts=[];unread=0;tabs();return}
 try{nts=await api("/notifications?select=id,kind,post_id,body,read,created_at&order=created_at.desc&limit=30");unread=nts.filter(n=>!n.read).length;tabs();if(view==="nt")renderNts()}catch(e){}
}
function renderNts(){
 const ico={comment:"💬",reply:"↩️",help:"🙌",thanks:"💛",like:"♥"};
 $("ntList").innerHTML=!S?'<div class="empty">Log in to see your notifications.</div>':nts.length?`<ul class="nts">${nts.map(n=>`<li><button class="nt${n.read?"":" unread"}" data-id="${n.id}" data-p="${n.post_id||""}"><span>${ico[n.kind]||"🔔"}</span><span>${esc(n.body)}<small>${ago(n.created_at)}</small></span></button></li>`).join("")}</ul>`:'<div class="empty"><b>No notifications yet.</b><br>Comments, replies, helpers, thanks, and likes will show up here.</div>';
}
$("ntList").onclick=e=>{
 const b=e.target.closest("button.nt");if(!b)return;
 const n=nts.find(x=>x.id===b.dataset.id);
 if(n&&!n.read){n.read=true;unread=Math.max(0,unread-1);api("/notifications?id=eq."+n.id,{method:"PATCH",...MIN,body:JSON.stringify({read:true})}).catch(()=>{})}
 if(b.dataset.p){cat="all";setView("board");goPost(b.dataset.p)}else{tabs();renderNts()}
};
$("ntRead").onclick=async()=>{
 try{await api("/notifications?read=eq.false",{method:"PATCH",...MIN,body:JSON.stringify({read:true})});nts.forEach(n=>n.read=true);unread=0;tabs();renderNts()}
 catch(e){toast("Could not update notifications.")}
};
function goPost(id){
 setTimeout(()=>{
  const c=document.querySelector('.card[data-pid="'+id+'"]');
  if(c){c.scrollIntoView({behavior:"smooth",block:"center"});c.classList.add("flash");setTimeout(()=>c.classList.remove("flash"),2500)}
  else toast("That post is no longer on the board.");
 },200);
}
function hashPost(){const m=location.hash.match(/^#post=([0-9a-f-]{36})$/i);if(m){cat="all";if(view!=="board")setView("board");goPost(m[1])}}
(function(){
 const f={nbD:10,nbB:2,nbH:16,nbO:8};
 Object.keys(f).forEach(id=>{$(id).oninput=()=>{const v=$(id).value.trim(),n=v?parseInt(v,f[id]):NaN;Object.keys(f).forEach(o=>{if(o!==id)$(o).value=isNaN(n)?"":n.toString(f[o]).toUpperCase()})}});
 const run=min=>{try{$("jsOut").textContent=JSON.stringify(JSON.parse($("jsIn").value),null,min?0:2)}catch(e){$("jsOut").textContent="Invalid JSON: "+e.message}};
 $("jsFmt").onclick=()=>run(false);$("jsMin").onclick=()=>run(true);
 const rx=()=>{
  const p=$("rxP").value;if(!p){$("rxOut").textContent="Type a pattern.";return}
  try{
   const fl=$("rxF").value.replace(/[^dgimsuy]/g,""),re=new RegExp(p,fl.includes("g")?fl:fl+"g"),m=[...$("rxT").value.matchAll(re)];
   $("rxOut").textContent=m.length+" match"+(m.length===1?"":"es")+(m.length?": "+m.slice(0,5).map(x=>JSON.stringify(x[0])).join(", "):"");
  }catch(e){$("rxOut").textContent="Invalid pattern"}
 };
 ["rxP","rxF","rxT"].forEach(i=>$(i).oninput=rx);
 const en=fn=>()=>{try{$("enOut").textContent=fn($("enIn").value)}catch(e){$("enOut").textContent="Could not convert that text."}};
 $("b64e").onclick=en(s=>btoa(unescape(encodeURIComponent(s))));
 $("b64d").onclick=en(s=>decodeURIComponent(escape(atob(s))));
 $("urle").onclick=en(encodeURIComponent);$("urld").onclick=en(decodeURIComponent);
})();
(function(){
 document.querySelectorAll("[data-h]").forEach(b=>b.onclick=async()=>{
  try{const buf=await crypto.subtle.digest(b.dataset.h,new TextEncoder().encode($("hsIn").value));$("hsOut").textContent=[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,"0")).join("")}
  catch(e){$("hsOut").textContent="Hashing needs https or localhost."}
 });
 const out=t=>$("gnOut").textContent=t;
 $("uuidB").onclick=()=>{
  if(crypto.randomUUID)return out(crypto.randomUUID());
  const a=crypto.getRandomValues(new Uint8Array(16));a[6]=a[6]&15|64;a[8]=a[8]&63|128;
  const h=[...a].map(x=>x.toString(16).padStart(2,"0")).join("");out([h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join("-"));
 };
 $("pwB").onclick=()=>{
  const n=Math.min(64,Math.max(8,parseInt($("pwLen").value)||16)),set="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*";
  out([...crypto.getRandomValues(new Uint32Array(n))].map(x=>set[x%set.length]).join(""));
 };
 const ts=()=>{
  const v=$("tsIn").value.trim();if(!v){$("tsOut").textContent="Enter a Unix timestamp.";return}
  let n=Number(v);if(isNaN(n)){$("tsOut").textContent="That is not a number.";return}
  if(Math.abs(n)<1e11)n*=1000;
  const d=new Date(n);
  $("tsOut").textContent=isNaN(d)?"Invalid date.":d.toISOString()+"\n"+d.toLocaleString("en-PH",{timeZone:"Asia/Manila"})+" (Manila)";
 };
 $("tsIn").oninput=ts;
 $("tsNow").onclick=()=>{$("tsIn").value=Math.floor(Date.now()/1000);ts()};
 const tt=()=>{
  const ex=$("ttIn").value.toUpperCase().replace(/\bAND\b/g,"&&").replace(/\bOR\b/g,"||").replace(/\bNOT\b/g,"!").replace(/\bXOR\b/g,"^");
  const vars=[...new Set(ex.match(/[A-Z]/g)||[])].sort();
  if(!ex.trim()||!/^[A-Z01\s()!&|^]+$/.test(ex)||/[A-Z]{2,}/.test(ex)||!vars.length){$("ttOut").textContent="Use letters A to E with AND, OR, NOT, XOR and parentheses.";return}
  if(vars.length>5){$("ttOut").textContent="Use at most 5 variables.";return}
  try{
   const f=new Function(...vars,"return ("+ex+")"),n=vars.length,rows=[];
   for(let i=0;i<2**n;i++){const v=vars.map((_,k)=>(i>>(n-1-k))&1);rows.push(v.join("  ")+"  |  "+(+!!f(...v)))}
   $("ttOut").textContent=vars.join("  ")+"  |  F\n"+rows.join("\n");
  }catch(e){$("ttOut").textContent="Could not read that expression."}
 };
 $("ttIn").oninput=tt;tt();
})();
let lbPeriod="week";
async function loadLb(){
 const box=$("lbList");box.innerHTML=skel(4);
 try{renderLb(await api("/rpc/get_leaderboard",{method:"POST",body:JSON.stringify({period:lbPeriod})})||[])}
 catch(e){console.error(e);box.innerHTML='<div class="empty">Could not load the leaderboard. Run supabase-add-leaderboard.sql in Supabase, then refresh.</div>'}
}
function renderLb(rows){
 const medal=["🥇","🥈","🥉"];
 const row=(r,i)=>`<li class="lbrow${S&&r.uid===S.uid?" me":""}"><span class="rank">${medal[i]||i+1}</span><span class="av" style="background:${esc(r.col)}">${esc(r.av)}</span><span class="who2"><b><a class="alink" href="user.html?id=${r.uid}">${esc(r.nm)}</a></b><small>${esc(r.sch||"Student")} · ${r.helped} helped</small></span><span class="pts">${r.earned}<small>pts</small></span></li>`;
 $("lbList").innerHTML=rows.length?`<ol class="lb">${rows.map(row).join("")}</ol>`:`<div class="empty"><b>No one is on the board yet.</b><br>Tap "I can help" on a post to earn the first points.</div>`;
 const i=S?rows.findIndex(r=>r.uid===S.uid):-1;
 $("lbMe").textContent=!S?"Log in to join the leaderboard.":i>=0?"You are #"+(i+1)+" with "+rows[i].earned+" points.":"You are not in the top 20 yet. Help other students to climb.";
}
$("lbTabs").onclick=e=>{const b=e.target.closest("[data-p]");if(!b)return;lbPeriod=b.dataset.p;document.querySelectorAll("#lbTabs button").forEach(x=>x.setAttribute("aria-pressed",x===b));loadLb()};
let unread=0,isAdmin=false,nts=[],sort="new",replyTo=null,rpid=null;
function openReport(id){rpid=id;$("rerr").textContent="";$("rf").reset();$("rdlg").showModal()}
$("rcancel").onclick=()=>$("rdlg").close();
$("rf").onsubmit=async e=>{
 e.preventDefault();
 const btn=$("rf").querySelector("[type=submit]");btn.disabled=true;
 try{
  await api("/reports",{method:"POST",...MIN,body:JSON.stringify({post_id:rpid,reason:$("rreason").value,note:$("rnote").value.trim()||null})});
  reported.add(rpid);$("rdlg").close();render();toast("Thanks. We will review this post.");
 }catch(err){
  if(/duplicate|23505/i.test(err.message)){reported.add(rpid);$("rdlg").close();render();toast("You already reported this post.")}
  else $("rerr").textContent=err.message||"Could not send the report.";
 }
 btn.disabled=false;
};
let visits=null;
const seen=new Set(ls("hlp.seen",[]));
const io="IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(en=>{
 if(!en.isIntersecting)return;
 const id=en.target.dataset.pid;io.unobserve(en.target);
 const p=posts.find(x=>x.id===id);
 if(!p||seen.has(id)||(S&&p.user_id===S.uid))return;
 seen.add(id);put("hlp.seen",[...seen].slice(-500));p.views=(p.views||0)+1;
 api("/rpc/add_view",{method:"POST",body:JSON.stringify({pid:id})}).catch(()=>{});
}),{threshold:.6}):null;
function watch(){if(io)document.querySelectorAll("#list .card[data-pid]").forEach(c=>io.observe(c))}
async function loadVisits(){
 try{
  let c=null;try{c=sessionStorage.getItem("hlp.v")}catch(e){}
  if(!c){try{sessionStorage.setItem("hlp.v","1")}catch(e){}visits=await api("/rpc/add_visit",{method:"POST",body:"{}"})}
  else visits=(await api("/site_stats?select=visits"))[0].visits;
  render();
 }catch(e){}
}
const RES=[
{c:"Any",n:"Google Scholar",u:"https://scholar.google.com",d:"Find papers and theses for your RRL."},
{c:"Any",n:"arXiv",u:"https://arxiv.org",d:"Free preprints in computer science and math."},
{c:"Any",n:"Philippine E-Journals",u:"https://ejournals.ph",d:"Free full-text journals published in the Philippines."},
{c:"Any",n:"Stack Overflow",u:"https://stackoverflow.com",d:"Search answers to almost any error message."},
{c:"Web development",n:"MDN Web Docs",u:"https://developer.mozilla.org",d:"The reference for HTML, CSS, and JavaScript."},
{c:"Web development",n:"freeCodeCamp",u:"https://www.freecodecamp.org",d:"Free courses with projects and certificates."},
{c:"Web development",n:"The Odin Project",u:"https://www.theodinproject.com",d:"A free full-stack web development path."},
{c:"Web development",n:"web.dev",u:"https://web.dev",d:"Guides on performance, accessibility, and modern web."},
{c:"Web development",n:"Can I use",u:"https://caniuse.com",d:"Check browser support for web features."},
{c:"Web development",n:"CodePen",u:"https://codepen.io",d:"Try front-end code live in the browser."},
{c:"Programming & algorithms",n:"CS50",u:"https://cs50.harvard.edu/x",d:"Harvard's free intro to computer science."},
{c:"Programming & algorithms",n:"LeetCode",u:"https://leetcode.com",d:"Practice problems for interviews and algorithms."},
{c:"Programming & algorithms",n:"HackerRank",u:"https://www.hackerrank.com",d:"Coding challenges in many languages."},
{c:"Programming & algorithms",n:"VisuAlgo",u:"https://visualgo.net",d:"Animated visuals of data structures and algorithms."},
{c:"Programming & algorithms",n:"GeeksforGeeks",u:"https://www.geeksforgeeks.org",d:"Tutorials on data structures, algorithms, and CS topics."},
{c:"Programming & algorithms",n:"Programiz",u:"https://www.programiz.com",d:"Beginner-friendly tutorials for Python, C, Java, and more."},
{c:"Data & AI",n:"Kaggle",u:"https://www.kaggle.com",d:"Datasets, notebooks, and free micro-courses."},
{c:"Data & AI",n:"Hugging Face Learn",u:"https://huggingface.co/learn",d:"Free courses on machine learning and NLP."},
{c:"Data & AI",n:"Google ML Crash Course",u:"https://developers.google.com/machine-learning/crash-course",d:"A fast, practical intro to machine learning."},
{c:"Data & AI",n:"SQLBolt",u:"https://sqlbolt.com",d:"Interactive SQL lessons."},
{c:"Cybersecurity & networking",n:"TryHackMe",u:"https://tryhackme.com",d:"Guided hands-on security labs."},
{c:"Cybersecurity & networking",n:"OWASP",u:"https://owasp.org",d:"Top web security risks and how to prevent them."},
{c:"Cybersecurity & networking",n:"Cisco Networking Academy",u:"https://www.netacad.com",d:"Networking and security courses."},
{c:"Cybersecurity & networking",n:"Linux Journey",u:"https://linuxjourney.com",d:"Learn the Linux command line step by step."},
{c:"Tools & version control",n:"GitHub",u:"https://github.com",d:"Host your code and work with teammates."},
{c:"Tools & version control",n:"Git documentation",u:"https://git-scm.com/doc",d:"Official Git book and reference."},
{c:"Tools & version control",n:"diagrams.net",u:"https://www.diagrams.net",d:"Free tool for flowcharts, ERDs, and UML."},
{c:"Tools & version control",n:"Figma",u:"https://www.figma.com",d:"Design app screens and prototypes."},
{c:"Tools & version control",n:"Postman",u:"https://www.postman.com",d:"Test and document APIs."},
{c:"Tools & version control",n:"regex101",u:"https://regex101.com",d:"Test and explain regular expressions."},
{c:"Student perks & careers",n:"GitHub Student Developer Pack",u:"https://education.github.com/pack",d:"Free tools and credits for students."},
{c:"Student perks & careers",n:"JetBrains for students",u:"https://www.jetbrains.com/community/education",d:"Free IDEs for learning."},
{c:"Student perks & careers",n:"roadmap.sh",u:"https://roadmap.sh",d:"Step-by-step career roadmaps for developers."},
{c:"Student perks & careers",n:"DOST-SEI",u:"https://sei.dost.gov.ph",d:"Science and technology scholarships."}
];
const COURSES=["All",...new Set(RES.map(r=>r.c).filter(c=>c!=="Any"))];
let rc="All";
function renderRes(){
 $("ctabs").innerHTML=COURSES.map(c=>`<button class="tab" data-c="${esc(c)}" aria-pressed="${rc===c}">${esc(c)}</button>`).join("");
 $("sites").innerHTML=RES.filter(r=>rc==="All"||r.c===rc||r.c==="Any").map(r=>`<article class="card site" style="--cc:${r.c==="Any"?"var(--c-other)":"var(--brand)"}"><div class="kind">${r.c==="Any"?"All courses":esc(r.c)}</div><h3>${esc(r.n)}</h3><p>${esc(r.d)}</p><a class="go" href="${esc(r.u)}" target="_blank" rel="noopener noreferrer">Visit ${esc(host(r.u))}</a></article>`).join("");
}
$("ctabs").onclick=e=>{const b=e.target.closest("[data-c]");if(b){rc=b.dataset.c;renderRes()}};

(async()=>{loadVisits();await loadMe();acct();bonus();loadNts();await load();hashPost()})();