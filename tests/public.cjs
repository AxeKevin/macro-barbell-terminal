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
const script=html.split('<script>')[1].split('</script>')[0]
function boot(hash='',test,seed){
 const inputs=[],changes=[],results={innerHTML:''}
 const root={clientWidth:390,innerHTML:'',
   addEventListener(type,fn){
     if(type==='input')inputs.push(fn)
     if(type==='change')changes.push(fn)
   },
   change(id,value){for(const fn of changes)fn({target:{id,value,dataset:{}}})},
   querySelector(q){return q==='#mf-results'?results:null},
   search(value){
     results.innerHTML=''
     for(const fn of inputs)fn({target:{id:'mf-search',value,dataset:{}}})
     return results.innerHTML
   }}
 // Only advance the animation when the test requests a tick.
 const timers=new Set()
 const context=vm.createContext({assert,console,location:{hash},document:{getElementById(){return root}},
   setTimeout(fn){timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)},
   pending:()=>timers.size,tick(){
     assert.equal(timers.size,1)
     const [fn]=timers;timers.delete(fn);fn()
   }})
 const source=seed?script.replace(/^briefStart\(\)/m,()=>';('+seed.toString()+')();briefStart()'):script
 if(seed)assert.ok(source!==script,'Fixture was not injected before startup')
 const program=test?source.replace(/\}\)\(\);\s*$/,()=>';('+test.toString()+')();})();'):source
 if(test)assert.ok(program!==source,'UI test function was not injected')
 vm.runInContext(program,context)
 assert.equal(timers.size,0)
 return root.innerHTML
}
boot('',check)
// Exercise startup routes with a fresh state, including unrecognized anchors.
for(const [hash,marker] of [
 ['#learn/flow','class="tx-map"'],['#learn/GOLD','data-go="metric:GOLD"'],
 ['#learn/index','id="ls-query"'],['#learn/2','data-go="watchFlow:0"'],
 ['#managers','id="mf-search"'],['#learn/UNKNOWN','class="pubspark"'],
 ['#managers/1','class="pubspark"'],['#briefing','id="br-issue"'],
 ['#briefing/3999-12-31','class="pubspark"']
])assert.ok(boot(hash).includes(marker),hash)
// Keep the published issue intact and add a synthetic archive only in this VM.
function twoIssues(){
 const latest=BRIEFINGS[0]
 const archived={...latest,date:'2001-01-01',highlights:['测试期 <旧>'],
   stories:[{by:'机构',fact:'测试事实',why:'测试影响',time:'01-01 09:00',sources:[['来源','https://example.org/source']],topics:['金融'],title:'上期要闻'}]}
 BRIEFINGS.splice(1,BRIEFINGS.length-1,archived)
}
assert.match(boot('#briefing/2001-01-01',null,twoIssues),/测试期 &lt;旧&gt;/)
boot('',function checkBriefing(){
 const [latest,archived]=BRIEFINGS
 const go=action=>{
   assert.ok(ROOT.innerHTML.includes('data-go="'+action+'"'),action)
   route(action,'button')
   assert.doesNotMatch(ROOT.innerHTML,/undefined|NaN|Infinity|\[object Object\]/)
 }
 const issue=i=>{
   assert.equal(page,7)
   assert.deepEqual(briefState,{index:i,topic:'全部',open:1})
   assert.ok(ROOT.innerHTML.includes('<option value="'+i+'" selected>'+BRIEFINGS[i].date))
   assert.ok(ROOT.innerHTML.includes(BRIEFINGS[i].date+' 09:30 · 北京时间'))
   for(const line of BRIEFINGS[i].highlights)assert.ok(ROOT.innerHTML.includes(esc(line)))
 }
 const source=(fragment,name,url)=>{
   assert.match(url,/^https:\/\//)
   assert.ok(fragment.includes('href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)),name)
 }
 assert.match(ROOT.innerHTML,/data-go="page:7" class="tx-card br-card"/)
 go('page:7');issue(0)
 assert.match(ROOT.innerHTML,/disabled>下一期/)
 assert.equal(latest.markets.length,12)
 const quotes=ROOT.innerHTML.split('<div class="br-quote">').slice(1)
 assert.equal(quotes.length,12)
 for(const [i,[,name,value,delta,day,label,url]] of latest.markets.entries()){
   const quote=quotes[i]
   for(const text of [name,value||'待核',delta||(value?'涨跌待核':'暂无读数')])assert.ok(quote.includes(esc(text)),name)
   if(day)assert.ok(quote.includes('datetime="'+day+'"'))
   if(url)source(quote,label,url)
   else assert.match(quote,/来源待核/)
 }
 for(const [copy,name,url] of latest.watch){
   assert.ok(ROOT.innerHTML.includes(esc(copy)))
   source(ROOT.innerHTML,name,url)
 }
 for(const topic of ['全部','金融','科技','政治','军事']){
   go('brTopic:'+topic)
   const rows=latest.stories.map((s,i)=>[s,i]).filter(([s])=>topic==='全部'||s.topics.includes(topic))
   assert.equal(briefState.topic,topic)
   assert.equal(briefState.open,rows.length?1<<rows[0][1]:0)
   assert.deepEqual(Array.from(ROOT.innerHTML.matchAll(/data-go="brStory:(\d+)"/g),m=>+m[1]),rows.map(([,i])=>i))
   if(!rows.length)continue
   go('brStory:'+rows[0][1])
   assert.doesNotMatch(ROOT.innerHTML,/br-story-body|aria-expanded="true"/)
   go('brAll')
   const cards=ROOT.innerHTML.split('<article class="br-story br-expanded">').slice(1)
   assert.equal(cards.length,rows.length)
   for(const [i,[s]] of rows.entries()){
     const card=cards[i].split('</article>')[0]
     assert.match(card,/aria-expanded="true"/)
     for(const text of [s.title,s.time,s.fact,s.why,s.by])assert.ok(card.includes(esc(text)),s.title)
     assert.ok(s.sources.length)
     for(const [name,url] of s.sources)source(card,name,url)
   }
   go('brAll');assert.equal(briefState.open,0)
   assert.doesNotMatch(ROOT.innerHTML,/br-story-body/)
 }
 go('brDate:1');issue(1)
 assert.match(ROOT.innerHTML,/disabled>上一期/)
 assert.ok(ROOT.innerHTML.includes(archived.stories[0].title))
 go('brTopic:科技');assert.match(ROOT.innerHTML,/class="br-empty"/)
 assert.doesNotMatch(ROOT.innerHTML,/data-go="brAll"|data-go="brStory:/)
 go('brDate:0');issue(0)
 ROOT.change('br-issue','1');issue(1)
 go('brTopic:金融');go('brStory:0')
 const saved={...briefState}
 go('page:5');go('return')
 assert.deepEqual(briefState,saved)
 assert.match(ROOT.innerHTML,/data-go="brStory:0" aria-expanded="false"/)
 go('return');assert.equal(page,0)
 go('page:7');issue(0)
},twoIssues)
function check(){
 const verify=()=>{assert.doesNotMatch(ROOT.innerHTML,/undefined|NaN|Infinity|\[object Object\]/);assert.ok(ROOT.innerHTML.length>400)}
 const go=action=>{
   assert.ok(ROOT.innerHTML.includes('data-go="'+action+'"'),'Missing action '+action)
   route(action,'button');verify()
 }
 const selected=action=>assert.ok(ROOT.innerHTML.split('data-go="'+action+'"')[1]?.split('>')[0].includes('aria-pressed="true"'),action)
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
   assert.equal(learning.hop,0)
   assert.ok(row.chain.length>=2,key)
   assert.equal(row.hops.length,row.chain.length-1,key)
   assert.equal(new Set(row.hops).size,row.hops.length,key)
   for(const [i,why] of row.hops.entries()){
     if(i)go('txNext')
     assert.equal(learning.hop,i,key)
     assert.ok(typeof why==='string'&&why.trim().length>0,key)
     assert.ok(ROOT.innerHTML.includes('<p>'+esc(why)+'</p>'),key+' hop '+i)
     for(const [j,role] of [[i,'tx-origin'],[i+1,'tx-arrival']]){
       const node=ROOT.innerHTML.split('class="'+role+'"')[1]?.split('</li>')[0]
       assert.ok(node?.includes(esc(row.chain[j])),key+' node '+j)
     }
   }
   assert.match(ROOT.innerHTML,/data-go="txNext" disabled/)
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
 // All three scenarios need a distinct explanation and caveat at each step.
 go('school:flow')
 assert.deepEqual(txCases.map(c=>c.name),['通胀降温','衰退担忧','市场早有预期'])
 assert.deepEqual(txAssets.map(a=>a[0]),['A 股科技','红利低波','人民币黄金'])
 const endings=new Set()
 for(const [i,c] of txCases.entries()){
   const prior=learning.beat
   go('txCase:'+i);selected('txCase:'+i)
   assert.equal(learning.beat,prior)
   assert.equal(c.paths.length,3)
   for(const [a,path] of c.paths.entries()){
     go('txAsset:'+a);selected('txAsset:'+a)
     assert.equal(path.length,3)
     for(const [j,step] of [txStart,c.lead,...path].entries()){
       const action=j<2?'txJump:'+j:'txNode:'+a+j
       go(action);selected(action)
       assert.deepEqual([learning.txCase,learning.branch,learning.beat],[i,a,j])
       for(const text of [step.title,step.why,step.check])assert.ok(text&&ROOT.innerHTML.includes(text))
       assert.ok(LESSONS[step.key]&&ROOT.innerHTML.includes('data-go="learn:'+step.key+'"'))
     }
     endings.add(path.at(-1).why)
   }
 }
 assert.equal(endings.size,9)
 // Replay, pause, resume, auto-stop, jump, and navigate away during playback.
 go('txPlay');assert.equal(learning.beat,0);tick()
 assert.equal(learning.beat,1)
 go('txPlay');assert.equal(pending(),0)
 go('txPlay')
 for(let i=2;i<=4;i++){tick();assert.equal(learning.beat,i)}
 assert.equal(pending(),0)
 assert.match(ROOT.innerHTML,/重播/)
 go('txPrev');assert.equal(learning.beat,3)
 const flow={...learning}
 go('txPlay');go('learn:'+txCases[2].paths[2][1].key)
 assert.equal(pending(),0)
 go('txPlay');tick();assert.equal(learning.hop,1)
 go('return');assert.deepEqual(learning,flow);assert.equal(pending(),0)
 for(const [i,[,,course]] of txAssets.entries()){
   go('course:'+course);go('watchFlow:'+i)
   assert.deepEqual([learning.mode,learning.branch,learning.beat,learning.txCase],['flow',i,0,0])
 }
 // Repeated rows aggregate only for an identical CUSIP, reporting unit and option side.
 const position=(qty,side='',unit='SH',id='001234567')=>['EXAMPLE','COM',id,qty*10,qty,unit,side]
 const comparison=mfCompare({reports:[
   {period:'2026-06-30',rows:[position(2),position(3),position(7,'Put'),position(1,'','SH','22788C105')]},
   {period:'2026-09-30',rows:[position(4),position(7,'Call'),position(4,'','PRN'),position(4,'','SH','22788C105')]}
 ]})
 assert.equal(comparison.length,5)
 const stock=comparison.find(r=>r.change==='down')
 assert.deepEqual([stock.kind,stock.before.usd,stock.diff],['shares',50,-1])
 assert.equal(comparison.find(r=>r.side==='Put').change,'missing')
 assert.equal(comparison.find(r=>r.side==='Call').change,'new')
 assert.equal(comparison.find(r=>r.kind==='debt').change,'new')
 assert.equal(comparison.find(r=>r.change==='split').diff,null)
 go('page:0');go('page:6')
 assert.equal(MANAGERS.length,6)
 assert.deepEqual(MANAGERS.map(m=>m.cik).sort(),Object.keys(mfProfiles).sort())
 for(const [i,m] of MANAGERS.entries()){
   go('mfPick:'+i);selected('mfPick:'+i)
   assert.deepEqual(managerState,{index:i,kind:'shares',filter:'all',query:'',offset:0})
   assert.ok(ROOT.innerHTML.includes(esc(m.name)))
   assert.ok(m.reports.length>=2)
   for(const report of m.reports.slice(-2)){
     for(const value of [report.period,report.filed])assert.ok(ROOT.innerHTML.includes(value))
     for(const url of [report.url,report.table]){
       assert.match(url,/^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\//)
       assert.ok(ROOT.innerHTML.includes('href="'+esc(url)+'"'))
     }
   }
   if(mfStale(m))assert.match(ROOT.innerHTML,/历史记录/)
   const rows=mfCompare(m)
   for(const kind of new Set(rows.map(r=>r.kind))){
     go('mfKind:'+kind);selected('mfKind:'+kind)
     const group=rows.filter(r=>r.kind===kind)
     if(kind==='options')assert.match(ROOT.innerHTML,/本期标的股数/)
     if(group.length>mfPageSize){
       go('mfOffset:'+mfPageSize)
       assert.ok(ROOT.innerHTML.includes('第 '+(mfPageSize+1)+'–'))
     }
     for(const change of new Set(group.map(r=>r.change))){
       go('mfFilter:'+change);selected('mfFilter:'+change)
       assert.equal(managerState.offset,0)
       const matches=group.filter(r=>r.change===change)
       const cards=ROOT.innerHTML.split('<li class="mf-row">').slice(1).map(s=>s.split('</li>')[0])
       assert.equal(cards.length,Math.min(matches.length,mfPageSize))
       for(const [n,card] of cards.entries()){
         assert.ok(card.includes(matches[n].cusip)&&card.includes('mf-delta mf-'+change+'"'))
         if(change==='split'){
           assert.equal(matches[n].diff,null)
           assert.ok(card.includes('https://www.sec.gov/Archives/edgar/data/'+matches[n].split[2]))
         }
       }
     }
     go('mfClear');selected('mfFilter:all')
     assert.ok(ROOT.search(group[0].cusip).includes(group[0].cusip))
     assert.match(ROOT.search('<img onerror="bad()">'),/无匹配项/)
     go('mfFilter:all')
     assert.ok(ROOT.innerHTML.includes(esc(managerState.query)))
     assert.doesNotMatch(ROOT.innerHTML,/<img onerror=/)
     go('mfClear');assert.equal(managerState.query,'')
   }
 }
 go('mfPick:0')
 const first=mfCompare(MANAGERS[0]).find(r=>r.kind==='shares')
 go('mfFilter:'+first.change)
 assert.ok(ROOT.search(first.cusip).includes(first.cusip))
 const savedManager={...managerState}
 go('page:5');go('return')
 assert.deepEqual(managerState,savedManager)
 assert.ok(ROOT.innerHTML.includes('value="'+first.cusip+'"'))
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
