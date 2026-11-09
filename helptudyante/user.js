const CAT={respondent:"Respondents",volunteer:"Volunteers",tutor:"Tutors",rrl:"RRL & sources",scholarship:"Scholarships",other:"Other"};
(async()=>{
 const id=new URLSearchParams(location.search).get("id")||"";
 if(!/^[0-9a-f-]{36}$/i.test(id)){$("card").innerHTML='<p class="note">No student selected.</p>';return}
 try{
  const [pr]=await api("/profiles?select=name,avatar,color,school,course,location,bio&id=eq."+id);
  if(!pr){$("card").innerHTML='<p class="note">Student not found.</p>';return}
  const [st,ps]=await Promise.all([
   rpc("user_stats",{uid:id}).catch(()=>null),
   api("/posts?select=id,cat,title,created_at,done,views,likes(count)&user_id=eq."+id+"&order=created_at.desc&limit=50")
  ]);
  document.title=pr.name+" — Helptudyante";
  const sub=[pr.school,pr.course,pr.location].filter(Boolean).map(esc).join(" · ");
  $("card").innerHTML=`<div class="top"><span class="av big" style="background:${esc(pr.color)}">${esc(pr.avatar)}</span><div><h1>${esc(pr.name)}</h1><p class="note" style="margin:0">${sub||"Student"}</p></div></div>`
   +(pr.bio?`<p>${esc(pr.bio)}</p>`:"")
   +(st?`<div class="chips"><span class="chip">${st.earned} points earned</span><span class="chip">${st.helped} posts helped</span><span class="chip">${st.thanked} thanks received</span><span class="chip">${st.posts} requests posted</span></div>`:"");
  $("posts").innerHTML=ps.length?ps.map(p=>`<li class="item"><a href="helptudyante.html#post=${p.id}">${esc(p.title)}</a><small>${CAT[p.cat]||""} · ${new Date(p.created_at).toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"})} · ♥ ${p.likes&&p.likes[0]?p.likes[0].count:0} · ${p.views||0} views${p.done?" · Filled":""}</small></li>`).join(""):'<li class="note">No requests yet.</li>';
 }catch(e){console.error(e);$("card").innerHTML='<p class="note">Could not load this student. Run supabase-add-admin-and-user-page.sql in Supabase, then refresh.</p>'}
})();