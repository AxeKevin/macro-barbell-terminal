const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const site=__dirname+'/../docs/'
const html=fs.readFileSync(site+'index.html','utf8')
const data=JSON.parse(fs.readFileSync(site+'macro_dashboard_data.json'))
const stat=JSON.parse(fs.readFileSync(site+'status.json'))
assert.deepEqual(fs.readdirSync(site).sort(),['.nojekyll','index.html','macro_dashboard_data.json','status.json'])
assert.equal(data.meta.version,stat.version)
assert.ok(html.includes('name="macro-version" content="'+stat.version+'"'))
assert.doesNotMatch(html,/const P=|account\.json|P\.rows|private\/|"securities"\s*:\s*\d|"snapshots"\s*:|"floating"\s*:|"invested"\s*:|SERVERCHAN|github_pat_|ghp_[a-zA-Z0-9]{15}|<script [^>]*src=|localStorage|sessionStorage|XMLHttpRequest|navigator\.sendBeacon/)
assert.doesNotMatch(html,/const WEEKLY_INPUT=|const P=|account\.json|application\/x-pem-file/)
assert.equal(Object.keys(data.series).length,76)
for(const k of ['SP500','CBBTCUSD','BAMLH0A0HYM2']){
 assert.equal(data.series[k].points.length,0)
 assert(data.series[k].restricted)
}
const root={clientWidth:390,innerHTML:'',addEventListener(){},querySelector(){return null}}
const context=vm.createContext({assert,console,document:{getElementById(){return root}}})
const script=html.split('<script>')[1].split('</script>')[0]
vm.runInContext(script.replace(/\}\)\(\);\s*$/,';('+check.toString()+')();})();'),context)
function check(){
 const verify=()=>{assert.doesNotMatch(ROOT.innerHTML,/undefined|NaN|Infinity|\[object Object\]/);assert.ok(ROOT.innerHTML.length>400)}
 verify()
 assert.equal(new Set(keys.flat()).size,76)
 assert.equal(assetsMissing(),false)
 function assetsMissing(){return keys.flat().some(k=>!D[k])}
 assert.equal(Object.keys(EV[0].data).sort().join(','),'DGS10,VIXCLS')
 for(let key of keys.flat()){route('metric:'+key);verify();assert(ROOT.innerHTML.includes(esc(D[key].name)))}
 route('page:2')
 for(let i=0;i<EV.length;i++){route('evt:'+i);for(let k of ['VIXCLS','DGS10']){route('eventK:'+k);verify()}}
 for(let i=0;i<5;i++){route('lab:'+i);verify();for(let f of ['now','target','band','dd','cut'])assert.equal(form[f],'')}
 assert.match(sim([4,-2,5,0]),/-2.93/)
 assert.equal(plan({now:10,target:5,band:1,dd:null,cut:null,thesis:'ok',channel:'ok'})[0],'考虑主动调减')
 route('page:4');verify()
 assert.match(ROOT.innerHTML,/我的持仓/)
 assert.match(ROOT.innerHTML,/type="password"/)
 assert.doesNotMatch(ROOT.innerHTML,/type="file"|逐笔持仓|券商显示口径/)
 const sample={received:'2025-01-01',securities:100,floating:1,invested:50,complete:true,rows:[['000010',50,2,null,100,1,null]],names:{'000010':'测试样本'}}
 const next={...sample,received:'2025-01-08',securities:125,rows:[['000010',40,2,null,80,1,null],['000020',5,9,null,45,0,null]],names:{...sample.names,'000020':'新样本'}}
 const book={schema:'jb-weeks-1',snapshots:[sample,next]}
 assert.equal(validateBook(book).snapshots.length,2)
 assert.deepEqual(ledgerDelta(next,sample).map(x=>x.diff),[-10,5])
 assert.equal(ledgerDelta(sample,next)[1].label,'本期未见')
 assert.equal(ledgerDelta(sample,null)[0].change,null)
 assert.throws(()=>validateBook({...book,snapshots:[sample,{...next,floating:1.01}]}))
 assert.throws(()=>validateBook({...book,snapshots:[sample,sample]}))
 assert.throws(()=>validateBook({...book,snapshots:[{...sample,complete:false}]}))
 route('page:0');verify()
}
console.log('Public HTML, version, links and interaction tests passed')
