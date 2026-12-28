'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const {createHash,webcrypto}=require('node:crypto')
const {setup,seal,generateSecret,safeRecord,fingerprint}=require('../scripts/seal.cjs')
const S=require('../web/vault.js'),A=require('../web/device.js')
const file=path.resolve(__dirname,'../docs/index.html')
const html=fs.readFileSync(file,'utf8')
const script=html.split('<script>')[1].split('</script>')[0]
assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(script).digest('base64')+"'"))
assert.ok(html.includes("connect-src 'none'"))
assert.doesNotMatch(html,/\bfetch\(|new WebSocket\(|<script src=|<iframe|localStorage|sessionStorage/)
const env=JSON.parse(script.match(/^const SEALED=(.+);$/m)[1])
assert.deepEqual(env,require('../web/sealed.json'))
const demo={received:'2025-01-01',securities:100,floating:1,invested:50,complete:true,rows:[['000010',50,2,null,100,1,null]],names:{'000010':'演示品种'}}
const next={...demo,received:'2025-01-08',securities:125,rows:[['000010',40,2,null,80,1,null],['000020',5,9,null,45,0,null]],names:{...demo.names,'000020':'演示新增'}}
const single={schema:'jb-weeks-1',snapshots:[demo]}
const pair={schema:'jb-weeks-1',snapshots:[demo,next]}
const demoPassword='local-demo-not-a-real-password'
async function run(){
 const owner=await setup(demoPassword)
 const box=await seal(owner,single)
 assert.equal(fingerprint(box),fingerprint(owner))
 assert.deepEqual(await S.open(box,demoPassword),single)
 await assert.rejects(S.open(box,generateSecret()))
 const later=await seal(box,pair)
 assert.equal(fingerprint(later),fingerprint(owner))
 assert.deepEqual(await S.open(later,demoPassword),pair)
 assert.notEqual(box.iv,later.iv)
 assert.throws(()=>safeRecord({...single,snapshots:[{...demo,securities:5}]}))
 const pin='391705',other='932741'
 const salt=webcrypto.getRandomValues(new Uint8Array(24))
 const enrollment=await A.close(await S.derive(demoPassword,salt,['encrypt']),later,'enroll',await A.wrapPIN(later,await S.ownerKey(later,demoPassword,true),pin))
 const record={...enrollment,salt:S.pack(salt)}
 const local=await A.register(later,record,demoPassword)
 assert.equal(local.key.extractable,false)
 await assert.rejects(A.register(later,record,'not-the-password'))
 await assert.rejects(A.personal(later,local,other))
 const keys=await A.personal(later,local,pin)
 assert.equal(keys.extractable,false)
 assert.deepEqual(await S.readBook(later,keys),pair)
 const live=A.remember(local,keys,10000)
 const nextWeek=await seal(later,single)
 assert.deepEqual(await S.readBook(nextWeek,live.lease),single)
 assert(A.current(live,20000))
 assert(!A.current(live,10000+30*86400000))
 assert(!A.current(A.dropLease(live)))
 const edited=await A.replacePIN(later,await A.personal(later,local,pin,true),other)
 await assert.rejects(A.personal(later,edited,pin))
 assert.deepEqual(await S.readBook(later,await A.personal(later,edited,other)),pair)
 const mock=script.replace(/^const SEALED=.+;$/m,'const SEALED='+JSON.stringify(later)+';').replace(/^const ENROLL=.+;$/m,'const ENROLL='+JSON.stringify(record)+';')
 const callbacks={},root={clientWidth:375,innerHTML:'',querySelector(q){
    return {'#vault-pass':field,'#open-vault button':btn,'#vault-warning':err,'[data-private-panel]':root.innerHTML.includes('data-private-panel')?{}:null}[q]||null
 },addEventListener(k,f){(callbacks[k]??=[]).push(f)}}
 const field={value:'',focus(){}},btn={},err={}
 const scope=vm.createContext({document:{getElementById(){return root}},crypto:webcrypto,TextEncoder,TextDecoder,btoa,atob,console})
 vm.runInContext(mock.replace(/\}\)\(\);\s*$/,'globalThis.testAPI={route,nav,lock:weeklyLedger.clear};})();'),scope)
 const go=i=>scope.testAPI.route('page:'+i,'nav')
 const submit=v=>{field.value=v;return callbacks.submit[0]({target:{id:'open-vault'},preventDefault(){}})}
 const click=v=>callbacks.click.forEach(f=>f({target:{closest(selector){return selector==='button[data-ledger]'?{dataset:{ledger:v}}:null}}}))
 const locked=()=>{assert.match(root.innerHTML,/查看密码/);assert.doesNotMatch(root.innerHTML,/演示品种|000010|演示新增|逐笔持仓/)}
 go(4);locked()
 await submit('not-a-match');locked();assert.match(err.textContent,/未能解锁/)
 const waiting=submit(demoPassword);go(0);go(4);await waiting;locked()
 btn.disabled=false
 await submit(demoPassword)
 assert.match(root.innerHTML,/演示品种/);assert.match(root.innerHTML,/数量减少/);assert.match(root.innerHTML,/本期新增/)
 assert.equal(field.value,'');assert.doesNotMatch(root.innerHTML,/125\.00/)
 click('mask');assert.match(root.innerHTML,/125\.00/)
 click('lock');locked()
 await submit(demoPassword);go(0);assert.doesNotMatch(root.innerHTML,/演示品种/);scope.testAPI.nav.back();assert.match(root.innerHTML,/演示品种/);click('lock');locked()
 if(process.argv[2]==='demo'){
    const file=path.resolve(process.argv[3])
    if(file.startsWith(path.resolve(__dirname,'..')+path.sep))throw Error('Use a temporary folder')
    fs.writeFileSync(file,html.replace(script,()=>mock).replace(/script-src 'sha256-[^']+'/,()=>"script-src 'sha256-"+createHash('sha256').update(mock).digest('base64')+"'"),{mode:0o600})
 }
 console.log('OK: credentials, local PIN, reset, expiry, weekly data, tab retention, manual lock, history, CSP.')
}
run().catch(e=>{console.error(e.stack.split('\n').map(x=>x.slice(0,115)).slice(-9));process.exitCode=1})
