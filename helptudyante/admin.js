async function load(){
 const [st,rows]=await Promise.all([rpc("admin_stats"),rpc("admin_reports")]);
 $("admin").innerHTML=`<div class="chips" style="margin:0 0 6px"><span class="chip">${st.users} students</span><span class="chip">${st.posts} posts</span><span class="chip">${st.open_posts} still open</span><span class="chip">${st.reports} reported</span></div>
 <h2>Reported posts</h2>`+(rows&&rows.length?`<ul class="list">${rows.map(r=>`<li class="item">
  <b>${esc(r.ptitle)}</b>
  <small>by ${esc(r.author)} · ${r.n} report${r.n===1?"":"s"} · ${esc(r.reasons||"")}</small>
  <span>${esc((r.pdescr||"").slice(0,220))}</span>
  ${r.notes?`<small>Notes: ${esc(r.notes)}</small>`:""}
  <div class="row"><a class="back" href="helptudyante.html#post=${r.pid}">View on board</a><button data-a="dismiss" data-id="${r.pid}">Dismiss reports</button><button class="danger" data-a="del" data-id="${r.pid}">Delete post</button></div>
 </li>`).join("")}</ul>`:'<p class="note">No reported posts. Nice.</p>');
}
$("admin").onclick=async e=>{
 const b=e.target.closest("button");if(!b)return;
 const id=b.dataset.id;
 try{
  if(b.dataset.a==="del"){if(!confirm("Delete this post for everyone? This cannot be undone."))return;await rpc("admin_delete_post",{pid:id});toast("Post deleted.")}
  else if(b.dataset.a==="dismiss"){await rpc("admin_dismiss",{pid:id});toast("Reports dismissed.")}
  await load();
 }catch(err){toast(err.message||"Something went wrong.")}
};
(async()=>{
 if(!S){$("admin").innerHTML='<p class="note">Log in on the main site first, then come back to this page.</p>';return}
 let ok=false;try{ok=(await rpc("is_admin"))===true}catch(e){}
 if(!ok){$("admin").innerHTML='<p class="note">This page is only for site admins.</p>';return}
 try{await load()}catch(e){console.error(e);$("admin").innerHTML='<p class="note">Could not load. Run supabase-add-admin-and-user-page.sql first.</p>'}
})();