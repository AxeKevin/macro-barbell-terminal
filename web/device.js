// Preset enrollment can only be opened with the original long password.
// A browser stores neither password nor positions. No cross-origin requests.
const DeviceAccess=(()=>{
 const S=typeof PortfolioSeal==='undefined'?require('./vault.js'):PortfolioSeal
 const {pack,unpack}=S
 const rand=n=>crypto.getRandomValues(new Uint8Array(n))
 const id=box=>'jb:3:'+box.recipient+':'+box.salt+':'+box.keyIV
 const validPIN=s=>/^\d{6}$/.test(s)
 const period=30*86400000
 const aead=(name,iv,box)=>S.gcm(name,iv,id(box))
 async function close(key,box,what,obj){
   const iv=rand(12),bytes=new TextEncoder().encode(JSON.stringify(obj))
   try{return {iv:pack(iv),body:pack(await crypto.subtle.encrypt(aead(what,iv,box),key,bytes))}}
   finally{bytes.fill(0)}
 }
 async function reveal(key,box,what,o){
   const bytes=new Uint8Array(await crypto.subtle.decrypt(aead(what,unpack(o.iv),box),key,unpack(o.body)))
   try{return JSON.parse(new TextDecoder().decode(bytes))}finally{bytes.fill(0)}
 }
 async function wrapPIN(box,owner,pin){
   if(!validPIN(pin))throw Error('format')
   const salt=rand(24),iv=rand(12)
   const key=await S.derive(pin,salt)
   return {salt:pack(salt),iv:pack(iv),wrapped:pack(await crypto.subtle.wrapKey('pkcs8',owner,key,aead('local-pin',iv,box)))}
 }
 async function personal(box,record,pin,exportable=false){
   if(!record||!validPIN(pin))throw Error('format')
   const p=await reveal(record.key,box,'device',record.payload)
   const k=await S.derive(pin,unpack(p.salt))
   return crypto.subtle.unwrapKey('pkcs8',unpack(p.wrapped),k,aead('local-pin',unpack(p.iv),box),S.pairSpec,exportable,['unwrapKey'])
 }
 async function localRecord(box,capsule){
   const key=await crypto.subtle.generateKey(S.keySpec,false,['encrypt','decrypt'])
   return {key,payload:await close(key,box,'device',capsule)}
 }
 async function register(box,profile,master){
   const key=await S.derive(master,unpack(profile.salt),['decrypt'])
   const capsule=await reveal(key,box,'enroll',profile)
   return localRecord(box,capsule)
 }
 async function replacePIN(box,owner,newPIN){
   return localRecord(box,await wrapPIN(box,owner,newPIN))
 }
 function remember(rec,owner,now=Date.now()){
   if(!rec||!owner||owner.extractable!==false||owner.type!=='private')throw Error('Unexpected key')
   return {key:rec.key,payload:rec.payload,lease:owner,until:now+period}
 }
 const dropLease=rec=>rec?{key:rec.key,payload:rec.payload}:null
 const current=(rec,now=Date.now())=>!!(rec?.lease?.extractable===false&&rec.lease.type==='private'&&now<rec.until&&rec.until<=now+period)
 function database(win,box){
   const token=id(box)
   const run=(mode,op)=>new Promise((resolve,reject)=>{
     let done=false,db,tx
     const finish=(err,result)=>{
       if(done)return
       done=true;win.clearTimeout(timer);db?.close()
       if(err)reject(Error('Device storage unavailable'));else resolve(result)
     }
     const timer=win.setTimeout(()=>{try{tx?.abort()}catch{}finish(true)},4500)
     let req
     try{req=win.indexedDB.open('macro-barbell-terminal.access',1)}catch{finish(true);return}
     req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('devices'))req.result.createObjectStore('devices')}
     req.onblocked=req.onerror=()=>finish(true)
     req.onsuccess=()=>{
       db=req.result
       if(done){db.close();return}
       try{
         db.onversionchange=()=>db.close()
         tx=db.transaction('devices',mode)
         const st=tx.objectStore('devices'),result=op(st,token)
         tx.onabort=tx.onerror=()=>finish(true)
         tx.oncomplete=()=>finish(false,result.result)
       }catch{try{tx?.abort()}catch{}finish(true)}
     }
   })
   return {
     read:()=>run('readonly',(s,k)=>s.get(k)),
     write:rec=>run('readwrite',(s,k)=>s.put(rec,k)),
     forget:()=>run('readwrite',(s,k)=>s.delete(k)),
     stop:()=>run('readwrite',(s,k)=>{
       const r=s.get(k);r.onsuccess=()=>{if(r.result?.lease)s.put(dropLease(r.result),k)};return r
     })
   }
 }
 return {register,personal,wrapPIN,replacePIN,validPIN,current,remember,dropLease,database,close}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=DeviceAccess
