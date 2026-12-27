const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const valid=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s)
const str=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n
function check(q){
 return q&&Number.isInteger(q.grade)&&q.grade>=1&&q.grade<=12&&str(q.chapter,500)&&str(q.subject,100)&&str(q.difficulty,20)&&Array.isArray(q.questions)&&q.questions.length>0&&q.questions.length<=20&&q.questions.every(x=>x&&str(x.question,2000)&&Array.isArray(x.options)&&x.options.length===4&&x.options.every(o=>str(o,500))&&Number.isInteger(x.correct)&&x.correct>=0&&x.correct<4&&str(x.explanation,3000))
}
export async function mate(req,env){
 const db=env.BUCKET
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||req.headers.get('origin')!==new URL(req.url).origin)return reply({},403)
 const raw=await req.text()
 if(raw.length>180000)return reply({error:'Please share a shorter resource.'},413)
 const {action,key,code,name,member:m,item}=JSON.parse(raw)
 if(!valid(key)||!m||!str(m.name,32)||!Number.isInteger(m.count)||!Number.isInteger(m.avg))return reply({},400)
 const group=action==='create'?crypto.randomUUID():code
 if(!valid(group))return reply({error:'Invalid invite code.'},400)
 const path='groups/'+group+'/',id=path+'members/'+key
 if(action==='create'&&str(name,64))await db.put(path+'name',name)
 const title=await db.get(path+'name')
 if(!title)return reply({error:'Group not found.'},404)
 if(!['create','join'].includes(action)&&!await db.head(id))return reply({error:'Join this group first.'},403)
 if(action==='leave'){
  const list=await db.list({prefix:path+'items/'+key+'/'})
  await db.delete([id,...list.objects.map(x=>x.key)])
  return reply({})
 }
 await db.put(id,JSON.stringify({name:m.name,count:m.count,avg:m.avg}))
 if(['create','join'].includes(action))return reply({code:group,name:await title.text()})
 if(action==='share'){
  if(!item||!str(item.title,500)||!(item.quiz?check(item.quiz):str(item.text,150000)))return reply({error:'Unsupported resource.'},400)
  await db.put(path+'items/'+key+'/'+crypto.randomUUID(),JSON.stringify({title:item.title,by:m.name,...(item.quiz?{quiz:item.quiz}:{text:item.text})}))
 }
 if(action!=='read')return reply({})
 async function list(type){
  const l=await db.list({prefix:path+type+'/',limit:20})
  return (await Promise.all(l.objects.map(async x=>(await db.get(x.key))?.json()))).filter(Boolean)
 }
 return reply({members:await list('members'),items:await list('items')})
}
