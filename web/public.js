// Public market research only. All optional simulation inputs live in memory.
const pages=['本周观察','市场图谱','事件复盘','调仓推演','我的持仓','金融课堂','机构持仓','全球早报']
const publicMetrics=Object.keys(D)
const todayBJ=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
const liveDay=todayBJ>DAY?todayBJ:DAY
const live=createEngine(D,liveDay)
const fresh=(...ids)=>ids.every(k=>!D[k]?.restricted&&live.usable(k)&&usable(k))
const joint=(...ids)=>fresh(...ids)&&ids.every(k=>date(k)===date(ids[0]))
const restrictedCount=publicMetrics.filter(k=>D[k].restricted).length
const stale=publicMetrics.filter(k=>!D[k].restricted&&!fresh(k))
const failed=publicMetrics.filter(k=>!D[k].restricted&&D[k].error)
const reportAge=Math.floor((Date.parse(liveDay)-Date.parse(DAY))/86400000)
const charts=[['CN10Y','中债 10 年'],['DFII10','美债实际利率'],['VIXCLS','VIX'],['GOLD','黄金']]
let chosen=charts.find(x=>fresh(x[0]))?.[0]||'CN10Y'
const linkMetric=(k,name)=>button('metric:'+k,'<span title="'+learnTip(k)+'">'+esc(name)+' ›</span>')
const unavailable=k=>D[k].restricted?'仅来源链接':D[k].error?'采集异常':fresh(k)?'':'时效待复核'
const labelDate=k=>dt(k)+(unavailable(k)?' · '+unavailable(k):'')
const pubGlyphs={
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 pulse:'M2 12h5l3-8 4 16 3-8h5',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14'
}
const pubGlyph=name=>'<svg class="pubglyph" width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" d="'+pubGlyphs[name]+'"/></svg>'
const dayLine=()=>'<div class="pubtime"><p>行情批次生成时间 '+esc(RUN.generated)+'（北京时间）　·　版本 '+esc(RUN.version)+'</p><p>行情数据源为政府部门、交易所、指数机构与官方数据库。FRED 等平台收录的第三方数据在指标详情标明原始提供方。仅供研究，市场快照不代表实时交易价格。</p></div>'
function publicHero(){
 const vx=fresh('VIXCLS'), title=vx?(v('VIXCLS')>=30?'高波动，先复核':'按周复核'):'波动数据待更新'
 const body=!vx?'先复核最新的 VIX 观测，避免根据旧值判断恐慌程度。':v('VIXCLS')>=30?'美股预期波动上升。先检查信用压力和风险预算，单点高波动无法确认底部。':'波动率未触发观察条件，维持按周复核，不据此增加交易频率。'
 const k=chosen
 const useRun=reportAge===0&&RUN.signal&&RUN.watch, sub=useRun?esc(RUN.signal):title
 return '<section class="hero"><div class="pile"><div class="caps pubreview">'+pubGlyph(vx?'pulse':'clock')+'每周复核　 /　美股预期波动</div><h1>'+sub+'</h1><p>'+(useRun?esc(RUN.watch):body)+'</p><small>VIX 反映标普 500 的预期波动，A 股还要核对国内信用和企业盈利。</small><div class="flex">'+button('page:1','查看市场图谱 →','cta')+button('page:3','试算调仓')+'</div></div><div class="publine pubchart"><div class="filter">'+charts.map(([id,t])=>button('focus:'+id,t,'tabmini',k===id)).join('')+'</div><div class="between"><span class="chartnum">'+show(k)+'</span><small>'+labelDate(k)+'</small></div>'+chart(s(k).slice(-60),{key:k,dark:true,label:D[k].name})+'<div class="between"><small>最近 '+Math.min(s(k).length,60)+' 个观测值</small>'+'<div class="flex">'+button('learn:'+k,pubGlyph('book')+'读懂指标 ›','tabmini publearn')+button('metric:'+k,'查看原值 ›','tabmini')+'</div>'+'</div></div></section>'
}
function publicCard(name,value,status,note,links){
 const key=links[0][0]
 return '<article class="box pubpanel"><div class="between"><h3><span class="pubsymbol" data-theme="'+key+'">'+metricIcon(key)+'</span>'+name+'</h3>'+flag(status,!value)+'</div><div class="n">'+(value||'数据待核对')+'</div><p>'+note+'</p><div class="pubtrail">'+links.map(([k,title])=>linkMetric(k,title)).join('')+'</div></article>'
}
function publicSignals(){
 const stat=(k,t)=>{
   const pts=s(k).slice(-20)
   const spark=pts.length>1?'<span class="pubspark" role="img" aria-label="'+esc(t+'近 '+pts.length+' 期，从 '+show(k,pts[0][1])+' 到 '+show(k))+'">'+chart(pts,{key:k,mini:true})+'</span>':''
   return '<div class="pubstat">'+linkMetric(k,t)+'<div class="pubreading"><b>'+show(k)+'</b>'+spark+'</div><small class="'+(fresh(k)?'':'bad')+'">'+labelDate(k)+'</small></div>'
 }
 const macro=fresh('CN10Y','VIXCLS','DFII10')
 return '<div class="box pile"><div class="between"><h2>利率与市场情绪</h2>'+flag(macro?'查看各自观测日':'部分数据待复核',!macro)+'</div><div class="pubstats">'+stat('VIXCLS','预期波动 VIX')+stat('DFII10','美国 10 年实际利率')+stat('CN10Y','中债 10 年收益率')+'</div><details><summary>什么情况值得额外关注？</summary><p class="publegend">VIX 达到 30 仅触发高波动观察。利率变化还会影响资产估值。若美国实际利率上行，国内订单与信用扩张可能减弱对 A 股成长股的压力。两国收益率口径不同，不在这里直接相减。高收益债利差和标普指数可在原网站独立核对。上述示例未做策略回测，不能替代风险预算。</p><div class="pubtrail">'+linkMetric('BAMLH0A0HYM2','美国高收益债利差')+linkMetric('SP500','标普 500')+'</div></details></div>'
}
function publicCards(){
 const dy=date('H30269_DY'),bond=s('CN10Y').find(z=>z[0]===dy)
 const spread=fresh('H30269_DY','CN10Y')&&bond?v('H30269_DY')-bond[1]:null
 const orders=fresh('CNORDER')?v('CNORDER'):null
 const margin=joint('SSE_BUY','SSE_REPAY')?v('SSE_BUY')-v('SSE_REPAY'):null
 const gg=fresh('GOLD')
 const tech=joint('000688_RET1M','000688_RET3M')
 const quote=fresh('DEXCHUS')
 return '<div class="between"><h2>本周关注什么</h2><small>按观测日判断 · 点击下方指标查看原值</small></div><div class="half">'+
 publicCard('红利低波',num(spread)?sign(spread)+' 个百分点':'',num(spread)?dy:'缺少同日数据', (num(spread)?'指数股息率 '+show('H30269_DY')+'，同日十年国债收益率 '+show('CN10Y',bond[1])+'。':'股息率与十年国债收益率要对齐日期。')+'两者之差不能保证超额收益。若准备增加底仓，先核对分红覆盖与行业集中度。',[['H30269_DY','股息率'],['CN10Y','十年国债'],['980092_PE','自由现金流']])+
 publicCard('科技成长',tech?sign(v('000688_RET1M'))+'%':'',tech?dt('000688_RET1M'):'等待月报', (tech?'科创 50 近一月表现，近三月 '+sign(v('000688_RET3M'))+'%。':'请等待同一期月报。')+(tech&&v('000688_RET1M')>0&&v('000688_RET3M')<0?'短期反弹尚未扭转三个月跌幅，避免只看单月。':'实际利率上行可能压低成长估值，订单与回款改善可能抵消这部分压力。'),[['000688_RET1M','科创 50'],['931743_PE','半导体设备'],['DFII10','实际利率']])+
 publicCard('境内黄金',gg?show('GOLD'):'',gg?dt('GOLD'):'等待金价复核','上金所 Au99.99 收盘价。美元实际利率、汇率和避险需求可能相互抵消。检查分散风险的目的是否仍成立，再评估增减。',[['GOLD','现货黄金'],['DFII10','实际利率'],['COT_GOLD','机构持仓']])+
 publicCard('场内标普 500',quote?show('DEXCHUS'):'',quote?dt('DEXCHUS'):'汇率待复核','美元兑人民币影响未对冲的人民币收益。跨时区成交价与基金净值可能错位，买入前核对汇率、折溢价和申赎公告。',[['SP500','标普 500'],['DEXCHUS','美元兑人民币'],['VIXCLS','波动率']])+
 publicCard('沪市融资净买入',num(margin)?sign(margin)+' 亿元':'',num(margin)?dt('SSE_BUY'):'等待同日数据','用融资买入额减去融资偿还额。只覆盖沪市一部分杠杆交易，不能据此推断外资或全市场的资金方向。',[['SSE_BUY','买入额'],['SSE_REPAY','偿还额'],['SSE_BAL','余额']])+
 publicCard('国内制造业订单',num(orders)?fmt(orders,1):'',num(orders)?dt('CNORDER'):'等待数据复核',(num(orders)?'新订单指数'+(orders===50?'处于':orders>50?'高于':'低于')+' 50 的扩张收缩分界。':'新订单需要结合信贷数据。')+'社融改善后仍需看到订单传导到企业营收与现金流，才能提高对盈利修复的把握。',[['CNORDER','新订单'],['CNTSF','社融'],['CNM1','M1']])+'</div>'
}
function publicHealth(){
 return '<div class="box"><div class="between"><h2>数据检查</h2>'+flag((publicMetrics.length-restrictedCount)+' 项数值 · '+restrictedCount+' 项仅来源链接',stale.length>0)+'</div><details class="pubhealth"><summary>查看时效、采集状态和异常项</summary><p>其中 '+stale.length+' 项待复核，含 '+failed.length+' 项采集异常。仅来源链接的序列不纳入判断。日、周、月频观测分别超过 4、14、62 个自然日，或采集失败时，保留旧值并暂停相关判断。节假日可能触发保守提醒。</p><div class="filter">'+stale.map(k=>button('metric:'+k,esc(D[k].name)+' · '+labelDate(k),'slim')).join('')+'</div></details><small>政策事件为人工整理的历史案例。跨资产还可查阅比特币、原油、铜和大豆，以及 CFTC 分类持仓。</small><div class="pubtrail">'+[['CBBTCUSD','比特币'],['DCOILWTICO','原油'],['PCOPPUSDM','铜'],['PSOYBUSDM','大豆'],['COT_ES','期货净持仓']].map(([k,t])=>linkMetric(k,t)).join('')+'</div></div>'
}
function home(){
 const shortcuts='<section class="half br-shortcuts">'+briefCard()+
 button('school:flow',lsGlyph('trend')+'<span><b>传导动画</b><small>美联储降息，三类资产怎么走？</small></span>›','tx-card')+
 button('page:6',lsGlyph('ledger')+'<span><b>机构持仓</b><small>6 家管理人 · 对照两期 13F 申报</small></span>›','tx-card')+'</section>'
 return publicHero()+shortcuts+publicSignals()+publicCards()+publicHealth()
}
const simulations=['红利低波','科技成长','黄金','其他资产','场内标普 500']
const emptyForm=()=>({now:'',target:'',band:'',dd:'',cut:'',thesis:'review',channel:'unknown'})
let scenario=0
const drafts=simulations.map(emptyForm)
let form=drafts[0]
asset=0
eventK='DGS10'
function previewPlan(){
 let p={...form}
 for(let k of ['now','target','band','dd','cut'])p[k]=form[k]===''?null:Number(form[k])
 if(scenario!==4)p.channel='ok'
 if(['now','target','band','dd','cut'].some(k=>p[k]!==null&&(!num(p[k])||p[k]<0||p[k]>100))||p.cut===0)return '<b>请检查输入值</b><p>百分比范围为 0 至 100，回撤上限应大于 0。</p>'
 if(p.now===null&&p.thesis!=='broken'&&(p.dd===null||p.cut===null||p.dd<p.cut))return '<b>尚未设置当前占比</b><p>可先输入一个假设比例。没有持有的品种可填 0。留空时不推断建仓或卖出。</p>'
 const [t,n]=plan(p)
 return '<h3>'+t+'</h3><p>'+n+'</p>'
}
function lab(){
 let field=(k,t)=>'<label>'+t+'<input type="number" min="0" max="100" step="any" placeholder="未设定" autocomplete="off" data-input="'+k+'" value="'+esc(form[k])+'"></label>'
 let select=(k,t,options)=>'<label>'+t+'<select data-input="'+k+'">'+options.map(([x,n])=>'<option value="'+x+'" '+(x===form[k]?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
 return '<div class="between"><h2>调仓推演</h2>'+button('reset','清空本项','slim')+'</div><div class="box pile"><div class="filter">'+simulations.map((t,i)=>button('lab:'+i,t,'',scenario===i)).join('')+'</div><small>每次只推演一个品种，占比都按同一组合计算。各品种分开试算，切换后保留草稿。刷新时清空，输入只在当前页面使用。</small><div class="half">'+field('now','当前占组合比例 %')+select('thesis','持有理由',[['review','尚未核实'],['ok','仍然成立'],['broken','确认失效']])+field('target','目标占比 %')+field('band','允许上下偏离的百分点')+field('dd','组合净值从高点回撤 %')+field('cut','可承受的组合回撤上限 %')+(scenario===4?select('channel','场内折溢价',[['unknown','资料不齐'],['ok','核对后可以接受'],['high','超出可接受范围']]):'')+'</div><div id="result" class="callout tight" aria-live="polite">'+previewPlan()+'</div><small>回撤用剔除出入金后的净值计算，并以正数填写。示例只检查持有理由、风险预算、仓位偏离和场内折溢价，不含手续费和交易冲击，不能代替交易判断。</small></div>'+illustration()
}
learnStart()
briefStart()
const motion=createDeskMotion(ROOT)
const nav=motion.navigator({
  read:()=>({briefState:{...briefState},managerState:{...managerState},page,group,metric,eventIdx,eventK,chosen,scenario,learning:{...learning}}),
  restore:state=>{
    ({page,group,metric,eventIdx,eventK,chosen,scenario}=state)
    txStop();briefState={...state.briefState};learning={...state.learning};managerState={...state.managerState}
    form=drafts[scenario];asset=scenario===4?6:scenario
  },
  render,label:()=>page===1?D[metric].name:page===5?learnName():pages[page]
})
function render(opts={}){
 const leaving=!!ROOT.querySelector('[data-private-panel]')
 if(page!==4&&leaving)weeklyLedger.leave()
 if(leaving||page===4)opts={...opts,privateView:true}
 const back=nav.returnLabel?button('return','← 返回'+esc(nav.returnLabel),'slim jbReturn'):''
 chart.seq=0
 const reminder=reportAge>1?'<div class="pubwarning">最近一版数据批次为 '+esc(DAY)+'，距今 '+reportAge+' 天。请检查更新状态。图谱保留批次当时的标记，首页时效按当前日期复核。</div>':''
 const html='<header class="jbhead"><div class="pubbrand"><span class="logomark" aria-hidden="true"><i></i><i></i><i></i></span>宏观哑铃 <small>市场观察</small></div><nav class="jdnav">'+[0,7,1,2,3,5,6,4].map(i=>button('page:'+i,pages[i],'',page===i)).join('')+'</nav><div class="pubstamp"><small>数据批次　'+esc(DAY)+'</small><small>'+(publicMetrics.length-restrictedCount)+' 项数值 · '+stale.length+' 项待复核</small></div></header><div class="inner">'+back+reminder+[home,mapview,history,lab,ledgerView,learnHome,managerView,briefView][page]()+'</div><footer class="foot">'+dayLine()+'</footer>'
 motion.draw(html,opts)
 if(page===4&&!leaving)weeklyLedger.enter()
}
function route(str,trigger){
 if(str==='return'){txStop();return nav.back()}
 nav.capture()
 const from=page,prior=metric
 let [k,x]=str.split(':')
 if(trigger==='nav'&&k==='page'&&page===+x){
   if(page!==5||!learning.key)return motion.toTop()
   k='school';x=learning.mode
 }
 txAction(k,x)
 if(page===6)managerRoute(k,x)
 if(k==='page'&&+x===7&&page!==7)briefReset(0)
 if(page===7)briefRoute(k,x)
 if(k==='group'&&page===1&&group===+x||k==='focus'&&chosen===x)return
 if(k==='page'&&pages[+x])page=+x
 if(k==='focus'&&charts.some(a=>a[0]===x))chosen=x
 if(k==='metric'&&keys.some(q=>q.includes(x))&&D[x]){metric=x;group=keys.findIndex(q=>q.includes(x));page=1}
 if(k==='group'&&keys[+x]){page=1;group=+x;metric=keys[group].find(z=>D[z])}
 if(k==='evt'&&EV[+x])eventIdx=+x
 if(k==='eventK'&&['DGS10','VIXCLS'].includes(x))eventK=x
 if(k==='lab'&&simulations[+x]){scenario=+x;form=drafts[scenario];asset=scenario===4?6:scenario;page=3}
 if(k==='reset'){form=drafts[scenario]=emptyForm();if(scenario===4)motion.resetSimulation()}
 const detail=k==='metric'&&trigger!=='select'
 const lesson=learnRoute(k,x)
 const push=page!==from||(detail&&prior!==metric)||lesson
 const kind=push||k==='page'||detail?'page':['focus','eventK','evt','group','metric'].includes(k)?'chart':'local'
 const label=k==='focus'?D[chosen].name+' '+show(chosen):page===1?D[metric].name+' '+show(metric):page===2?EV[eventIdx].label+' '+D[eventK].name:k==='lab'?simulations[scenario]:k==='reset'?'当前推演已清空':page===5?learnName():pages[page]
 nav.commit({kind,push,nested:trigger!=='nav',anchor:detail&&from===1?'.mk-detail':k==='course'&&from===5?'.ls-read':'',label})
}
ROOT.addEventListener('click',e=>{const b=e.target.closest('button[data-go]');if(!b)return;route(b.dataset.go,b.closest('.jdnav')?'nav':'button')})
ROOT.addEventListener('change',e=>{if(e.target.id==='br-issue')route('brDate:'+e.target.value,'select');if(e.target.id==='metric'||e.target.id==='evt')route(e.target.id+':'+e.target.value,'select')})
ROOT.addEventListener('input',e=>{
 if(e.target.dataset.sim!==undefined){$('#sim').innerHTML=motion.rememberSimulation();return}
 const k=e.target.dataset.input;if(!k||!Object.hasOwn(form,k))return
 form[k]=e.target.value;$('#result').innerHTML=previewPlan()
})
render()
