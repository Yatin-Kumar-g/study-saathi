import fs from 'node:fs'
const assets={}
for(const file of fs.readdirSync('dist'))if(fs.statSync('dist/'+file).isFile())assets['/'+file]=fs.readFileSync('dist/'+file,'utf8')
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js',fs.readFileSync('server.mjs','utf8')+'\nconst assets='+JSON.stringify(assets)+`
export default {async fetch(req,env){
 let p=new URL(req.url).pathname
 if(p==='/api/mate'){try{return await mate(req,env)}catch{return reply({error:'Group storage unavailable. Please retry.'},503)}}
 if(p==='/')p='/index.html'
 if(!Object.hasOwn(assets,p))return new Response('Missing',{status:404})
 return new Response(assets[p],{headers:{'Content-Type':(p.endsWith('.html')?'text/html':p.endsWith('.css')?'text/css':p.endsWith('js')?'text/javascript':'text/plain')+'; charset=utf-8','Cache-Control':'no-cache'}})
}}`)
