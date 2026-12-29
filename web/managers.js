// SEC 13F observations only. Match by security and reporting basis, never by issuer name or manager nickname.
let managerState={index:0,kind:'shares',filter:'all',query:'',offset:0}
const mfProfiles={
 '0001067983':['伯克希尔','巴菲特','bank','同一证券可能分属多位申报管理人。这里按证券合并，现金和短期国债另查财报。'],
 '0001759760':['H&H','段永平线索','sprout','H&H 是申报机构。仅凭这份表，无法确认段永平的个人账户或决策。'],
 '0001709323':['喜马拉雅','李录','trend','同一发行人的不同股份类别分行列示，例如 Alphabet A 类和 C 类。'],
 '0001350694':['桥水','达利欧','spread','这里展示桥水的机构申报，不能代表某只全天候基金的真实配置。'],
 '0001649339':['Scion','迈克尔·伯里','umbrella','期权与股票分开看。季末出现看跌期权，不能单独证明机构净看空。'],
 '0001697748':['方舟投资','凯茜·伍德 · 木头姐','chip','这里是 ARK 投资管理公司的合并披露。要看单只 ARKK 基金，需另查基金持仓。']
}
const mfAliases={
 '025816109':'美国运通','037833100':'苹果','191216100':'可口可乐','02079K305':'谷歌母公司 A 类','02079K107':'谷歌母公司 C 类',
 '060505104':'美国银行','674599105':'西方石油','166764100':'雪佛龙','H1467J104':'安达保险','500754106':'卡夫亨氏',
 '78462F103':'标普 500 ETF · SPDR','464287200':'标普 500 ETF · iShares','67066G104':'英伟达','11135F101':'博通','512807306':'泛林集团',
 '007903107':'超威半导体','038222105':'应用材料','595112103':'美光科技','023135106':'亚马逊','69608A108':'Palantir',
 '717081103':'辉瑞','406216101':'哈里伯顿','60855R100':'莫利纳医疗','550021109':'露露乐蒙','116794207':'布鲁克优先股',
 '88160R101':'特斯拉','84615Q103':'太空探索技术公司 SpaceX','88023B103':'Tempus AI',
 '722304102':'拼多多 ADS','084670702':'伯克希尔 B 类','27579R104':'华美银行母公司','88034P109':'腾讯音乐 ADS',
 '01609W102':'阿里巴巴','47215P106':'京东 ADS','874039100':'台积电','056752108':'百度','36118L106':'富途控股',
 '950915108':'文远知行','732908108':'小马智行','00214Q104':'ARK 创新 ETF · ARKK',
 '594918104':'微软','254687106':'迪士尼','91324P102':'联合健康','22788C105':'CrowdStrike'
}
// Manually checked corporate actions affecting a specific pair of unadjusted quarters.
const mfActions={
 '2026-06-30/2026-09-30':{
  '22788C105':['CrowdStrike','1 拆 4','1535527/000153552726000029/crwd-20260826xex991.htm'],
  '032095101':['Amphenol','1 拆 2','820313/000110465926091969/tm2622441d1_ex99-1.htm'],
  '44951W106':['IES Holdings','1 拆 2','1048268/000104826826000175/iesc-20260930.htm'],
  '61174X109':['Monster Beverage','1 拆 2','865752/000110465926123503/mnst-20260930x10q.htm'],
  '624756102':['Mueller Industries','1 拆 2','89439/000008943926000025/ex-99_16302026stocksplit.htm']
 }
}
const mfKinds={shares:'股票与基金等',options:'期权',debt:'本金申报项'}
const mfLabels={all:'全部',up:'股数增加',down:'股数减少',flat:'持平',new:'本期新见',missing:'本期未见',split:'拆股待核',review:'数量待核'}
const mfPageSize=8
function mfProfile(m){return mfProfiles[m.cik]||[m.name,'机构','bank','']}
function mfStale(m){
 const latest=m.reports.at(-1)
 return !latest||Date.parse(typeof liveDay==='string'?liveDay:DAY)-Date.parse(latest.period)>150*86400000
}
function mfCollect(report){
 const out=new Map()
 for(const [issuer,cls,cusip,usd,qty,unit,side] of report.rows){
  const key=[cusip,unit,side||''].join('/')
  const r=out.get(key)||{issuer,cls,cusip,unit,side,usd:0,qty:0,kind:side?'options':unit==='SH'?'shares':'debt'}
  r.usd+=usd;r.qty+=qty;out.set(key,r)
 }
 return out
}
function mfCompare(m){
 const [old,now]=m.reports.slice(-2),a=mfCollect(old),b=mfCollect(now)
 return Array.from(new Set([...b.keys(),...a.keys()]),id=>{
  const before=a.get(id),after=b.get(id),info=after||before
  const split=before&&after&&mfActions[old.period+'/'+now.period]?.[info.cusip]
  const review=[before,after].some(r=>r?.qty===0&&r.usd>0)
  const diff=before&&after&&!split&&!review?after.qty-before.qty:null
  const change=split?'split':!before?'new':!after?'missing':review?'review':diff===0?'flat':diff>0?'up':'down'
  return {...info,before,after,diff,change,split,review}
 }).sort((a,b)=>(b.after?.usd??-1)-(a.after?.usd??-1)||b.usd-a.usd)
}
const mfTitle=r=>mfAliases[r.cusip]||r.issuer
const mfNumber=n=>fmt(n,0)
const mfShare=x=>x>0&&x<.00005?'低于 0.01%':fmt(100*x,2)+'%'
const mfChange=r=>r.diff===null?mfLabels[r.change]:!r.diff?'持平':(r.diff>0?'+':'−')+mfNumber(Math.abs(r.diff))
function mfOverview(rows){
 const latest=rows.filter(r=>r.after&&r.kind==='shares')
 const total=latest.reduce((a,r)=>a+r.usd,0)
 if(!total)return '<p class="fact">本期无可绘制的非期权股数申报项。</p>'
 const top=latest.slice(0,5),portion=top.reduce((a,r)=>a+r.usd,0)/total
 let start=0
 const arcs=top.map((r,i)=>{
  const end=start+r.usd/total*100,arc='var(--mf'+i+') '+start+'% '+end+'%'
  start=end;return arc
 }).join(',')+',#ffffff21 '+start+'% 100%'
 return '<section class="mf-feature"><div class="mf-concentration"><div class="mf-ring" style="background:conic-gradient('+arcs+')"><div><strong>'+mfShare(portion)+'</strong><small>前 '+top.length+' 项占比</small></div></div>'+
  '<div><small>本期非期权股数申报项</small><h3>'+latest.length+' 种证券</h3><small>按本类申报市值计算，未含现金和期权</small></div></div>'+
  '<div class="mf-ranking"><div class="mf-rank"><b>前 '+top.length+' 大证券</b><small>占比</small><small>股数变化</small></div>'+
  top.map((r,i)=>'<div class="mf-rank"><span title="'+esc(r.issuer+' · '+r.cls)+'"><i style="background:var(--mf'+i+')"></i>'+esc(mfTitle(r))+'</span><b>'+mfShare(r.usd/total)+'</b><span>'+mfChange(r)+'</span></div>').join('')+'</div></section>'
}
function mfRow(r){
 const labels=managerState.kind==='options'?['上期标的股数','本期标的股数']:managerState.kind==='debt'?['上期本金','本期本金']:['上期股数','本期股数']
 const side=r.side?'<span class="flag">'+(r.side==='Put'?'看跌 Put':'看涨 Call')+'</span>':''
 const cell=(label,value)=>'<div><small>'+label+'</small><span>'+value+'</span></div>'
 const first=mfTitle(r)
 const action=r.split?link('https://www.sec.gov/Archives/edgar/data/'+r.split[2],r.split[0]+' · '+r.split[1]):r.review?'<small>原表数量为 0，申报值非零，需核对。</small>':''
 return '<li class="mf-row"><div class="mf-security"><strong>'+esc(first)+'</strong>'+side+'<small>'+esc((r.issuer===first?'':r.issuer+' · ')+r.cls+' · '+r.cusip)+'</small>'+action+'</div>'+
  cell(labels[0],r.before?mfNumber(r.before.qty):'未见')+cell(labels[1],r.after?mfNumber(r.after.qty):'未见')+
  '<div class="mf-delta mf-'+r.change+'"><small>数量变化</small><b>'+mfChange(r)+'</b></div>'+
  cell('本期申报值（美元）',r.after?mfNumber(r.after.usd):'未见')+'</li>'
}
function mfResults(rows){
 const {query,filter,kind,offset}=managerState,terms=query.trim().toLowerCase().split(/\s+/)
 const found=rows.filter(r=>r.kind===kind&&(filter==='all'||r.change===filter)&&
   terms.every(q=>[mfTitle(r),r.issuer,r.cls,r.before?.issuer,r.before?.cls,r.cusip,r.side,r.side==='Put'?'看跌':r.side?'看涨':''].join(' ').toLowerCase().includes(q)))
 const n=found.length,skip=Math.min(offset,Math.max(0,Math.floor((n-1)/mfPageSize)*mfPageSize))
 const end=Math.min(skip+mfPageSize,n)
 const controls=(label,k)=>k<0||k>=n?'<button disabled class="slim">'+label+'</button>':button('mfOffset:'+k,label,'slim')
 const pages=n<=mfPageSize?'':'<div class="flex">'+controls('上一页',skip-mfPageSize)+controls('下一页',end)+'</div>'
 const unit=kind==='options'?'标的股数':kind==='debt'?'本金':'股数'
 return '<div class="between"><small role="status">'+(n?'第 '+(skip+1)+'–'+end+' 项，共 '+n+' 项':'无匹配项')+'</small>'+pages+'</div>'+
  (n?'<div class="mf-head"><span>发行人 · 类别 · CUSIP</span><span>上期'+unit+'</span><span>本期'+unit+'</span><span>数量变化</span><span>本期申报值（美元）</span></div>'+
  '<ul class="mf-list">'+found.slice(skip,end).map(mfRow).join('')+'</ul>':'<p class="fact">当前分类下没有匹配的证券。试试切换分类或清除筛选。</p>')
}
function mfDetails(rows){
 const {kind,query,filter}=managerState
 const list=rows.filter(r=>r.kind===kind)
 const labels=Object.entries(mfLabels).filter(([id])=>id==='all'||list.some(r=>r.change===id))
 const tabs=Object.keys(mfKinds).map(key=>[key,rows.filter(r=>r.kind===key).length]).filter(([,n])=>n)
 const split=list.some(r=>r.change==='split')?'<p class="mf-warn">已识别的拆股项目只列两期原数，不计增减。选择「拆股待核」可查看公告。其他项目仍需核实公司行动。</p>':''
 return '<section class="box pile mf-detail"><div class="between"><h2>两期明细</h2><div class="filter">'+tabs.map(([id,n])=>button('mfKind:'+id,mfKinds[id]+' · '+n,'',kind===id)).join('')+'</div></div>'+
  (kind==='options'?'<p class="mf-warn">期权按方向单列，股数和申报值对应标的证券。相同方向可含多种期限和行权价，无法据此判断权利金或净多空敞口。</p>':'')+
  '<p class="mf-note">按本期申报值排序。分类数统计两期合计去重项，按 CUSIP、单位和期权方向合并。原始数量未复权，拆股、合并与披露范围变化都可能影响差额。新见或未见不能证明建仓或清仓。</p>'+split+
  '<div class="between"><input type="search" aria-label="查找证券" id="mf-search" maxlength="64" value="'+esc(query)+'" placeholder="搜索中英文名称或 CUSIP">'+button('mfClear','清除筛选','slim')+'</div>'+
  '<div class="filter">'+labels.map(([id,label])=>button('mfFilter:'+id,kind==='shares'?label:label.replace('股数','数量'),'',filter===id)).join('')+'</div>'+
  '<div id="mf-results">'+mfResults(rows)+'</div></section>'
}
function mfReportLink(r,title){
 return '<div class="mf-period"><small>'+title+'季末</small><b>'+esc(r.period)+'</b><small>'+esc(r.filed)+' 披露</small><div class="flex">'+link(r.url,'申报索引')+link(r.table,'持仓原表')+'</div></div>'
}
function managerView(){
 const {index}=managerState,m=MANAGERS[index],[name,,icon,about]=mfProfile(m)
 const choices=MANAGERS.map((item,i)=>{
  const [short,alias,glyph]=mfProfile(item)
  return button('mfPick:'+i,lsGlyph(glyph)+'<span><b>'+esc(short)+'</b><small>'+esc(alias)+'</small></span>'+((item.error||mfStale(item))?'<em>'+(item.error?'待核':'历史')+'</em>':''),'mf-pick',index===i)
 }).join('')
 const head='<header class="between mf-header"><h1>机构持仓</h1><small>SEC 13F 季报 · 人名仅供检索，机构申报不代表个人持仓或投资决定</small></header><div class="mf-pickers">'+choices+'</div>'
 if(m.reports.length<2)return head+'<p class="fact">可核实的报告不足两期，暂不比较。'+link('https://www.sec.gov/edgar/browse/?CIK='+m.cik,'机构档案')+'</p>'
 const [old,now]=m.reports.slice(-2),rows=mfCompare(m)
 const late=mfStale(m)
 const status=(m.error?flag('核验失败，保留原报告',true):'')+(late?flag('历史记录 · 请勿视为当前仓位',true):'')
 const nameplate='<section class="box pile mf-summary"><div class="between"><h2>'+lsGlyph(icon)+esc(name)+'</h2><div class="flex">'+status+'<small>最近成功核对 '+esc(m.checked)+'</small></div></div>'+
  '<div class="mf-dates"><div class="tight"><b>'+esc(m.name)+'</b><p class="mf-note">'+about+'</p></div>'+mfReportLink(old,'上期')+mfReportLink(now,'本期')+'</div></section>'
 const note='<details class="box mf-help"><summary>13F 能说明什么？</summary><p>这份报告是美国监管规定范围内的季末证券快照，通常可在季末后 45 天内提交。两期持股差额无法还原期间交易、成本、动机或当前仓位。申报表未覆盖全部资产，不能用它推算现金比例。</p>'+
  '<p>图中按本期非期权 SH 项申报市值之和计算占比。证券类别不同会分开列示。基金按份额、存托证券（ADS / ADR）按申报单位计数，未折算成普通股。距季末超过 150 天标为历史记录。'+link('https://www.sec.gov/divisions/investment/13ffaq.htm','SEC 填报说明')+'</p></details>'
 return head+nameplate+mfOverview(rows)+mfDetails(rows)+note
}
function managerRoute(k,x){
 const st=managerState
 if(k==='mfPick'&&/^\d+$/.test(x)&&MANAGERS[+x]){
  managerState={index:+x,kind:'shares',filter:'all',query:'',offset:0}
 }else if(k==='mfKind'&&Object.hasOwn(mfKinds,x)){
  Object.assign(st,{kind:x,filter:'all',query:'',offset:0})
 }else if(k==='mfFilter'&&Object.hasOwn(mfLabels,x)){
  Object.assign(st,{filter:x,offset:0})
 }else if(k==='mfOffset'&&/^\d+$/.test(x)&&Number.isSafeInteger(+x)){
  st.offset=+x
 }else if(k==='mfClear'){
  Object.assign(st,{query:'',filter:'all',offset:0})
 }else return false
 return true
}
ROOT.addEventListener('input',e=>{
 if(e.target.id!=='mf-search')return
 managerState.query=e.target.value.slice(0,64)
 managerState.offset=0
 $('#mf-results').innerHTML=mfResults(mfCompare(MANAGERS[managerState.index]))
})
