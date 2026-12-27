export function setupMate({$,esc,readStore,info,play}){
 const body=document.body, small=matchMedia('(max-width:820px)')
 function save(k,v){localStorage.setItem(k,JSON.stringify(v))}
 function drawer(open){
  body.classList.toggle('folded',!open)
  body.classList.toggle('expanded',open)
  $('fold').ariaExpanded=String(open)
  $('fold').ariaLabel=open?'Collapse sidebar':'Expand sidebar'
 }
 document.querySelectorAll('.nav').forEach(b=>{b.title=b.textContent.replace(/[✦◐0]/g,'').trim();if(b.dataset.page)b.ariaLabel=b.title})
 drawer(readStore(small.matches?'mobileRail':'rail',!small.matches))
 small.onchange=()=>drawer(!small.matches)
 $('fold').onclick=()=>{drawer(body.classList.contains('folded'));save(small.matches?'mobileRail':'rail',body.classList.contains('expanded'))}
 document.querySelector('.sidebar').addEventListener('click',e=>{if(small.matches&&e.target.closest('[data-page],[data-go]'))drawer(false)})
 function theme(d){body.classList.toggle('dark',d);$('themeName').textContent=d?'Light theme':'Dark theme';$('theme').title=$('themeName').textContent}
 theme(readStore('dark',false))
 $('theme').onclick=()=>{theme(!body.classList.contains('dark'));save('dark',body.classList.contains('dark'))}
 const groups=readStore('groups-v1',[])
 let active=groups[0], key=readStore('member-key','')
 const msg=t=>$('mateMsg').textContent=t
 async function call(action,g=active,data={}){
  if(!key){key=crypto.randomUUID();save('member-key',key)}
  const {profile,history}=info()
  const member={name:profile.name||'Student',count:history.length,avg:history.length?Math.round(history.reduce((n,h)=>n+h.score/h.questions.length*100,0)/history.length):0}
  const r=await fetch('/api/mate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key,code:g?.code,member,...data})})
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Group sharing requires the online StudyMate server.')
  const result=await r.json()
  if(!r.ok)throw Error(result.error||'Group unavailable.')
  return result
 }
 const run=fn=>async()=>{try{msg('');await fn()}catch(e){msg(e.message)}}
 function menu(){
  $('groupPanel').hidden=!active
  $('groupList').innerHTML=groups.map(g=>'<option value="'+g.code+'">'+esc(g.name)+'</option>').join('')
  if(active)$('groupList').value=active.code
  const {materials,history}=info()
  $('shareItem').innerHTML='<option value="">Select a resource or quiz</option>'+materials.map((f,i)=>'<option value="r'+i+'">Notes · '+esc(f.name)+'</option>').join('')+history.map((h,i)=>'<option value="q'+i+'">Quiz · '+esc(h.chapter)+' · '+new Date(h.date).toLocaleDateString()+'</option>').join('')
 }
 async function refresh(){
  const g=active
  if(!g)return
  const r=await call('read',g)
  if(g!==active)return
  $('members').innerHTML=r.members.map(m=>'<div class="history-row"><b>'+esc(m.name)+'</b><span>'+m.count+' quizzes · '+(m.count?m.avg+'% average':'No scores yet')+'</span></div>').join('')
  $('shared').innerHTML=r.items.map((f,i)=>'<div class="history-row"><div><b>'+esc(f.title)+'</b><p>'+esc(f.by)+'</p></div><button class="secondary" data-open="'+i+'">'+(f.quiz?'Start quiz':'Read notes')+'</button></div>').join('')||'<p class="hint">No shared items yet.</p>'
  $('shared').onclick=e=>{const f=r.items[e.target.dataset.open];if(!f)return;if(f.quiz)play(f.quiz);else{$('previewTitle').textContent=f.title;$('previewText').textContent=f.text;$('previewDialog').showModal()}}
 }
 function clear(){menu();$('members').textContent='';$('shared').textContent=''}
 for(const action of ['create','join'])$(action+'Group').onclick=run(async()=>{
  const input=$('groupInput').value.trim()
  if(!input)throw Error(action==='create'?'Enter a group name.':'Paste an invite code.')
  const g=await call(action,{code:input},{name:input})
  if(!groups.some(x=>x.code===g.code))groups.push(g)
  save('groups-v1',groups);active=g;$('groupInput').value='';clear();await refresh()
 })
 $('groupList').onchange=run(async()=>{active=groups.find(g=>g.code===$('groupList').value);clear();await refresh()})
 $('invite').onclick=run(async()=>{try{await navigator.clipboard.writeText(active.code);msg('Invite code copied. Send it privately to friends with site access.')}catch{msg(active.code)}})
 $('refresh').onclick=run(refresh)
 $('leave').onclick=run(async()=>{if(!confirm('Remove your progress and shared items from this group?'))return;const g=active;await call('leave',g);groups.splice(groups.findIndex(x=>x.code===g.code),1);save('groups-v1',groups);active=groups[0];clear();await refresh()})
 $('share').onclick=run(async()=>{
  const v=$('shareItem').value
  if(!v)throw Error('Select an item to share.')
  const i=+v.slice(1),{materials,history}=info()
  let item
  if(v[0]==='q'){const {chapter,grade,subject,difficulty,questions}=history[i];item={title:chapter,quiz:{chapter,grade,subject,difficulty,questions}}}
  else item={title:materials[i].name,text:materials[i].text}
  if(!confirm('Share “'+item.title+'” with everyone in '+active.name+'?'))return
  await call('share',active,{item});await refresh();msg('Shared with your group.')
 })
 const openMate=run(async()=>{clear();await refresh()})
 const syncGroups=()=>groups.forEach(g=>call('sync',g).catch(()=>{}))
 window.addEventListener('online',syncGroups)
 return {openMate,syncGroups}
}
