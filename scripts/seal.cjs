// Local only. No plaintext inputs, secrets or private file paths in the repository.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const {randomBytes,createHash,webcrypto:wc}=require('node:crypto')
const S=require('../web/vault.js')
const {pack,unpack}=S
const site=fs.realpathSync(path.resolve(__dirname,'..'))
const out=path.join(site,'web','sealed.json')
function outside(file,create=false){
 const f=create?path.join(fs.realpathSync(path.dirname(file)),path.basename(file)):fs.realpathSync(file)
 if(f===site||f.startsWith(site+path.sep))throw Error('Keep inputs outside the repository')
 return f
}
function fingerprint(box){return createHash('sha256').update([box.version,box.recipient,box.keyIV,box.salt,box.lock].join('|')).digest('hex')}
function generateSecret(){
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 return Array.from(randomBytes(30),b=>alphabet[b&31]).join('').match(/.{5}/g).join('-')
}
async function setup(password){
 const pair=await wc.subtle.generateKey({...S.pairSpec,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,['wrapKey','unwrapKey'])
 const recipient=pack(await wc.subtle.exportKey('spki',pair.publicKey))
 const salt=randomBytes(24),iv=randomBytes(12)
 const master=await S.derive(password,salt)
 const lock=await wc.subtle.wrapKey('pkcs8',pair.privateKey,master,S.gcm('key',iv,recipient))
 return {version:S.version,recipient,salt:pack(salt),keyIV:pack(iv),lock:pack(lock)}
}
async function seal(prior,book){
 const {version,recipient,salt,keyIV,lock}=prior
 if(version!==S.version)throw Error('format')
 const pub=await wc.subtle.importKey('spki',unpack(recipient),S.pairSpec,false,['wrapKey'])
 const dk=await wc.subtle.generateKey(S.keySpec,true,['encrypt','decrypt'])
 const iv=randomBytes(12),alg=S.gcm('book',iv,recipient)
 const src=Buffer.from(JSON.stringify(book))
 const buf=Buffer.alloc(Math.ceil(src.length/16384)*16384,32)
 buf.set(src);src.fill(0)
 const data=await wc.subtle.encrypt(alg,dk,buf)
 const key=await wc.subtle.wrapKey('raw',dk,pub,S.oaep)
 const check=Buffer.from(await wc.subtle.decrypt(alg,dk,data))
 if(!check.equals(buf)||key.byteLength!==384)throw Error('round trip failed')
 check.fill(0);buf.fill(0)
 return {version,recipient,salt,keyIV,lock,key:pack(key),iv:pack(iv),data:pack(data)}
}
function safeRecord(raw){
 const project=(x,fields)=>Object.fromEntries(fields.filter(k=>Object.hasOwn(x,k)).map(k=>[k,x[k]]))
 if(raw.schema!=='jb-weeks-1'||!Array.isArray(raw.snapshots)||!raw.snapshots.length||raw.snapshots.length>2000)throw Error('invalid archive')
 let last=''
 const dates=new Set()
 const day=d=>typeof d==='string'&&new Date(d).toISOString().slice(0,10)===d
 const snapshots=raw.snapshots.map(s=>{
   const x=project(s,['received','asof','securities','floating','dayChange','invested','complete'])
   if(!day(x.received)||x.received<=last||x.complete!==true||!Array.isArray(s.rows))throw Error('invalid snapshot')
   if(x.asof!=null&&(!day(x.asof)||dates.has(x.asof)||x.asof>x.received))throw Error('date')
   dates.add(x.asof);last=x.received
   if(![x.securities,x.floating,x.invested,x.dayChange??0].every(Number.isFinite)||x.invested<0||x.invested>100)throw Error('invalid totals')
   x.names=Object.create(null)
   let mv=0,pl=0
   x.rows=s.rows.map(row=>{
     if(!Array.isArray(row)||row.length!==7)throw Error('row')
     const [code,q,p,c,m,g,r]=row, n=s.names?.[code]
     if(typeof code!=='string'||!/^\d{6}$/.test(code)||x.names[code]||typeof n!=='string'||!n.trim()||n.length>60||/[<>\x00-\x1f]/.test(n))throw Error('name')
     if(!Number.isSafeInteger(q)||q<=0||p<=0||![p,c??0,m,g,r??0].every(Number.isFinite)||Math.abs(q*p-m)>.005001)throw Error('value')
     mv+=m;pl+=g;x.names[code]=n
     return row
   })
   if(Math.abs(mv-x.securities)>.005001||Math.abs(pl-x.floating)>.005001)throw Error('reconcile')
   return x
 })
 return {schema:raw.schema,snapshots}
}
async function run(){
 const [mode,source,option]=process.argv.slice(2)
 const book=safeRecord(JSON.parse(fs.readFileSync(outside(source),'utf8')))
 let box
 if(mode==='init'){
   if(fs.existsSync(out))throw Error('vault exists')
   const dest=outside(option,true)
   const pass=generateSecret()
   box=await seal(await setup(pass),book)
   require('node:assert/strict').deepEqual(await S.open(box,pass),JSON.parse(JSON.stringify(book)))
   fs.writeFileSync(dest,pass+'\n',{flag:'wx',mode:0o600})
 }else if(mode==='update'){
   const owner=JSON.parse(fs.readFileSync(out,'utf8'))
   if(!/^[a-f0-9]{64}$/.test(option)||fingerprint(owner)!==option)throw Error('owner mismatch')
   box=await seal(owner,book)
 }else throw Error('mode')
 const tmp=out+'.tmp'
 fs.writeFileSync(tmp,JSON.stringify(box)+'\n',{flag:'wx'})
 fs.renameSync(tmp,out)
 console.log('Verified sealed payload. Recipient fingerprint:',fingerprint(box))
}
module.exports={setup,seal,fingerprint,safeRecord,generateSecret}
if(require.main===module)run().catch(()=>{console.error('Stopped. Check the private archive, trusted recipient and output paths.');process.exitCode=1})
