const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const site=__dirname+'/../docs/'
const html=fs.readFileSync(site+'index.html','utf8')
const data=JSON.parse(fs.readFileSync(site+'macro_dashboard_data.json'))
const stat=JSON.parse(fs.readFileSync(site+'status.json'))
assert.match(html,/data:image\/webp;base64,UklGR/)
assert.doesNotMatch(html,/__CLASSROOM_WEBP__/)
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
 assert.equal((ROOT.innerHTML.match(/class="pubspark"/g)||[]).length,3)
 assert.equal((ROOT.innerHTML.match(/class="pubsymbol"/g)||[]).length,6)
 assert.equal(sceneChoices.length,studyPaths.length)
 assert.equal(new Set(studyPaths.map((_,i)=>lessonIcon(i))).size,studyPaths.length)
 for(const k of keys.flat())assert.match(metricIcon(k),/^<svg class="ls-icon"/)
 assert.equal(assetsMissing(),false)
 function assetsMissing(){return keys.flat().some(k=>!D[k])}
 assert.equal(Object.keys(EV[0].data).sort().join(','),'DGS10,VIXCLS')
 for(let key of keys.flat()){route('metric:'+key);verify();assert(ROOT.innerHTML.includes(esc(D[key].name)))}
 // Every public chart must have its own matching lesson and two valid comparisons.
 route('page:5','nav');verify()
 assert.equal(Object.keys(LESSONS).length,keys.flat().length)
 const checkPlot=(key,html)=>{
   if(!s(key).length){assert.doesNotMatch(html,/class="mk-spot /);return}
   assert(html.includes('class="mk-spot mk-'+(s(key).length===1?'single':'slider')))
   assert(html.includes('class="mk-pop"'))
 }
 for(const key of keys.flat()){
   route('metric:'+key)
   assert(ROOT.innerHTML.includes('data-go="learn:'+key+'"'))
   route('learn:'+key)
   verify()
   const row=LESSONS[key]
   assert(ROOT.innerHTML.includes(esc(row.analogy)))
   assert(ROOT.innerHTML.includes(esc(row.trap)))
   assert(ROOT.innerHTML.includes('data-go="metric:'+key+'"'))
   checkPlot(key,ROOT.innerHTML)
   for(const {key:k,why} of row.links){
     assert(ROOT.innerHTML.includes('data-go="learn:'+k+'"'))
     assert(ROOT.innerHTML.includes(esc(why)))
   }
 }
 for(const [i,c] of studyPaths.entries()){
   route('course:'+i);verify()
   assert(ROOT.innerHTML.includes(c.title))
   assert.equal(learning.demo,0)
   assert.match(ROOT.innerHTML,/class="ls-art"/)
   const views=new Set()
   for(const [j,choice] of sceneChoices[i][1].entries()){
     route('demo:'+j);verify()
     assert.equal(learning.demo,j)
     assert(ROOT.innerHTML.includes('aria-pressed="true">'+choice+'</button>'))
     views.add(lessonLab(i))
   }
   assert.equal(views.size,sceneChoices[i][1].length)
   route('demo:999');assert.equal(learning.demo,views.size-1)
   const savedDemo=learning.demo
   for(const [key] of c.steps)if(key)assert.ok(D[key])
   assert(ROOT.innerHTML.includes('基础词速查'))
   assert(!ROOT.innerHTML.includes(c.answer))
   route('answer:'+(1-c.correct));verify()
   assert(ROOT.innerHTML.includes('再看一步'))
   route('answer:'+c.correct);verify()
   assert(ROOT.innerHTML.includes('答对了'))
   assert(ROOT.innerHTML.includes(c.answer))
   const id=c.steps[0][0]
   route('learn:'+id);route('return')
   assert.equal(learning.demo,savedDemo)
   assert(ROOT.innerHTML.includes(c.answer))
 }
 assert.match(lessonExample(0,1)[0],/无上年值/)
 assert.equal(lessonExample(1,1)[2],'0.72 元')
 assert.equal(lessonExample(2,1)[2],'恰好持平')
 assert.equal(lessonExample(3,1)[2],'4 元')
 assert.equal(lessonExample(5,0)[2],'95 亿元')
 assert.equal(lessonExample(5,1)[2],'110 亿元')
 assert.equal(lessonExample(6,0)[2],'−2.08%')
 assert.equal(lessonExample(6,1)[2],'+4.04%')
 assert.equal(lessonExample(8,2)[2],'−5.66%')
 route('school:index');verify()
 assert.equal(learnMatches().length,76)
 for(const [i,groupKeys] of keys.entries()){route('shelf:'+i);assert.equal(learnMatches().length,groupKeys.length)}
 route('clean')
 for(const [q,k] of [['非农','PAYEMS'],['美国 cpi','CPIAUCNS'],['恐慌','VIXCLS'],['黄金','GOLD'],['红利 低波 股息','H30269_DY']]){
   learning.query=q;assert(learnMatches().includes(k));route('learn:'+k);route('return')
   assert.equal(learning.query,q)
 }
 learning.query='<img onerror="bad()">';assert(!learnIndex().includes('<img'))
 learning.query='基点';assert(learnList().includes('25 个基点'))
 route('clean')
 const beforeTest=D.SSE_BUY
 try{
   D.SSE_BUY={...beforeTest,error:'unavailable'}
   assert.equal(learnWorked(5),'')
 }finally{D.SSE_BUY=beforeTest}
 for(const i of [0,1,2,4,5])assert.doesNotMatch(learnWorked(i),/undefined|NaN|Infinity/)
 assert.equal(mkNearest([0,30,80],-1),0)
 assert.equal(mkNearest([0,30,80],19),1)
 assert.equal(mkNearest([0,30,80],78),2)
 assert.equal(mkNearest([0],8),0)
 assert.equal(mkNearest([0,30,80],105),2)
 route('page:0','nav');verify()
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
