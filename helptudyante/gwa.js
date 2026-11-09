const $=id=>document.getElementById(id);
const K="hlp.gwa",rows=$("gwaRows");
const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const st=ls(K,{scale:"ph",rows:[],pg:"",pu:""});

function mk(r){
 const d=document.createElement("div");d.className="grow";
 d.innerHTML='<input placeholder="Subject" aria-label="Subject" maxlength="40"><input type="number" step="any" placeholder="Grade" aria-label="Grade"><input type="number" step="any" min="0" placeholder="Units" aria-label="Units"><input type="checkbox" aria-label="Count in GWA"><button type="button" aria-label="Remove subject">✕</button>';
 const [n,g,u,c]=d.querySelectorAll("input");
 n.value=r.n||"";g.value=r.g||"";u.value=r.u||"";c.checked=r.c!==false;
 d.querySelector("button").onclick=()=>{d.remove();calc()};
 d.oninput=calc;d.onchange=calc;rows.appendChild(d);
}
const read=()=>[...rows.children].map(d=>{const [n,g,u,c]=d.querySelectorAll("input");return{n:n.value,g:g.value,u:u.value,c:c.checked}});

function calc(){
 const ph=$("gScale").value==="ph",rs=read();
 let sw=0,su=0,bad=false;
 rs.forEach(r=>{
  if(!r.c)return;
  const g=parseFloat(r.g),u=parseFloat(r.u);
  if(isNaN(g)||!(u>0))return;
  if(ph?(g<1||g>5):(g<0||g>100)){bad=true;return}
  sw+=g*u;su+=u;
 });
 const pg=parseFloat($("gPrevG").value),pu=parseFloat($("gPrevU").value),prev=!isNaN(pg)&&pu>0;
 put(K,{scale:$("gScale").value,rows:rs,pg:$("gPrevG").value,pu:$("gPrevU").value});
 let out=su?"GWA this term: "+(sw/su).toFixed(2)+" ("+su+" units)":"Add grades and units to see your GWA.";
 if(prev&&su)out+="\nCumulative GWA: "+((sw+pg*pu)/(su+pu)).toFixed(2)+" ("+(su+pu)+" units)";
 else if(prev)out="Cumulative GWA so far: "+pg.toFixed(2)+" ("+pu+" units)";
 $("gwaOut").textContent=out;
 $("gwaNote").textContent=(bad?"Some grades are outside the scale, so they were skipped. ":"")+(ph?"Common Latin honors cutoffs: Summa Cum Laude 1.25 or better, Magna 1.50, Cum Laude 1.75. Check your school's rules.":"");
}

$("gScale").value=st.scale;$("gPrevG").value=st.pg||"";$("gPrevU").value=st.pu||"";
(st.rows.length?st.rows:Array.from({length:5},()=>({}))).forEach(mk);
$("gScale").onchange=calc;$("gPrevG").oninput=calc;$("gPrevU").oninput=calc;
$("gwaAdd").onclick=()=>mk({});
$("gwaClear").onclick=()=>{rows.innerHTML="";for(let i=0;i<5;i++)mk({});$("gPrevG").value="";$("gPrevU").value="";calc()};
calc();
