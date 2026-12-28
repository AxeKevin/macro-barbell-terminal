// Browser and local writer share this authenticated Web Crypto format.
// The browser never posts a password. Only the public wrapping key is needed to publish.
const PortfolioSeal=(()=>{
 const enc=()=>new TextEncoder()
 const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const pack=b=>{const v=new Uint8Array(b);let s='';for(let i=0;i<v.length;i+=8192)s+=String.fromCharCode(...v.subarray(i,i+8192));return btoa(s)}
 const pairSpec={name:'RSA-OAEP',hash:'SHA-256'}
 const keySpec={name:'AES-GCM',length:256}
 const version='jb-sealed-1'
 const gcm=(what,iv,owner)=>({name:'AES-GCM',iv,tagLength:128,additionalData:enc().encode(version+'|'+what+'|'+owner)})
 const oaep={name:'RSA-OAEP'}
 const normalize=s=>s.toUpperCase().replace(/[\s-]/g,'')
 async function derive(password,salt,usage=['wrapKey','unwrapKey']){
   const bytes=enc().encode(normalize(password))
   try{
     const k=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey'])
     return await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:800000},k,keySpec,false,usage)
   }finally{bytes.fill(0)}
 }
 async function ownerKey(box,password,exportable=false){
   if(box.version!==version)throw new Error('format')
   const master=await derive(password,unpack(box.salt))
   return crypto.subtle.unwrapKey('pkcs8',unpack(box.lock),master,gcm('key',unpack(box.keyIV),box.recipient),pairSpec,exportable,['unwrapKey'])
 }
 async function open(box,password){return readBook(box,await ownerKey(box,password))}
 async function readBook(box,owner){
   if(box.version!==version)throw Error('format')
   const dataKey=await crypto.subtle.unwrapKey('raw',unpack(box.key),owner,oaep,keySpec,false,['decrypt'])
   const bytes=new Uint8Array(await crypto.subtle.decrypt(gcm('book',unpack(box.iv),box.recipient),dataKey,unpack(box.data)))
   try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}finally{bytes.fill(0)}
 }
 return {ownerKey,readBook,open,normalize,version,unpack,pack,pairSpec,keySpec,gcm,oaep,derive}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=PortfolioSeal
