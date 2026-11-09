const $=id=>document.getElementById(id);
const K="hlp.ide";
const TPL={
 hello:{html:'<h1>Hello, world!</h1>\n<p>Edit the code and press Run.</p>',css:'body{font-family:system-ui;padding:24px}\nh1{color:#16a34a}',js:'console.log("Hello from JavaScript");'},
 counter:{html:'<button id="btn">Clicked 0 times</button>',css:'body{font-family:system-ui;padding:24px}\nbutton{font-size:1.2rem;padding:10px 18px}',js:'let n=0;\nconst btn=document.getElementById("btn");\nbtn.onclick=()=>{\n  n++;\n  btn.textContent="Clicked "+n+" times";\n  console.log("count",n);\n};'},
 todo:{html:'<h2>To-do</h2>\n<input id="t" placeholder="New task">\n<button id="add">Add</button>\n<ul id="list"></ul>',css:'body{font-family:system-ui;padding:24px}\nli{margin:6px 0;cursor:pointer}',js:'const list=document.getElementById("list");\ndocument.getElementById("add").onclick=()=>{\n  const t=document.getElementById("t");\n  if(!t.value.trim())return;\n  const li=document.createElement("li");\n  li.textContent=t.value;\n  li.onclick=()=>li.remove();\n  list.appendChild(li);\n  t.value="";\n};'}
};
let code=(()=>{try{return JSON.parse(localStorage.getItem(K))||null}catch(e){return null}})()||{...TPL.hello};
let tab="html",timer=null;
const save=()=>{try{localStorage.setItem(K,JSON.stringify(code))}catch(e){}};

const shim=`(function(){const s=(t,a)=>parent.postMessage({hlp:1,t:t,a:a.map(x=>{try{return typeof x==="string"?x:JSON.stringify(x)}catch(e){return String(x)}})},"*");["log","info","warn","error"].forEach(k=>{const o=console[k];console[k]=(...a)=>{s(k,a);o.apply(console,a)}});addEventListener("error",e=>s("error",[e.message+(e.lineno?" (line "+e.lineno+")":"")]));addEventListener("unhandledrejection",e=>s("error",["Unhandled promise: "+e.reason]))})();`;
const build=withShim=>`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${code.css}</style>${withShim?`<script>${shim}<\/script>`:""}</head><body>${code.html}<script>${code.js.replace(/<\/script/gi,"<\\/script")}<\/script></body></html>`;

function run(){$("log").innerHTML="";$("view").srcdoc=build(true)}
addEventListener("message",e=>{
 const d=e.data;
 if(!d||!d.hlp||e.source!==$("view").contentWindow)return;
 const p=document.createElement("div");p.className="ln "+d.t;p.textContent=d.a.join(" ");
 $("log").appendChild(p);$("log").scrollTop=1e9;
});

function show(){$("code").value=code[tab]}
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{
 code[tab]=$("code").value;tab=b.dataset.t;show();
 document.querySelectorAll(".tabs button").forEach(x=>x.setAttribute("aria-pressed",x===b));
});
$("code").oninput=()=>{code[tab]=$("code").value;save();if($("auto").checked){clearTimeout(timer);timer=setTimeout(run,600)}};
$("code").onkeydown=e=>{
 if(e.key==="Tab"){e.preventDefault();const t=e.target,s=t.selectionStart;t.setRangeText("  ",s,t.selectionEnd,"end");t.dispatchEvent(new Event("input"))}
 else if((e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();run()}
};
$("run").onclick=run;
$("clr").onclick=()=>$("log").innerHTML="";
$("tpl").onchange=e=>{
 const v=e.target.value;e.target.value="";
 if(!v||!confirm("Replace your current code with this template?"))return;
 code={...TPL[v]};save();show();run();
};
$("reset").onclick=()=>{if(confirm("Reset the playground? Your code will be replaced.")){code={...TPL.hello};save();show();run()}};
$("dl").onclick=()=>{
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([build(false)],{type:"text/html"}));
 a.download="project.html";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
show();run();