// Five explanatory beats, not a market forecast. Each branch has an independent
// condition, mechanism, illustrative calculation and a link to a real series.
const txAssets=[['A 股科技','chip',1],['红利低波','dividend',3],['人民币黄金','gold',6]]
const txStep=(short,title,why,check,key)=>({short,title,why,check,key})
const txStart=txStep('美联储降息 25 个基点','先变的是美元隔夜利率目标',
 '假设美联储把联邦基金目标区间上下限各调低 0.25 个百分点。银行之间隔夜借美元的价格通常随之下降。投资者接下来要判断，低利率会持续多久。',
 '长债要持有多年。一次降息不代表十年期收益率也降 25 个基点，更不决定中国的利率。','DFEDTARU')
const txCases=[
 {name:'通胀降温',lead:txStep('降得比预期多','物价压力缓解，需求仍稳',
  '假设市场原本预计不降息。通胀降温后，美联储有空间放松政策。投资者把未来几年的短期利率预期调低，长期美债收益率可能随之回落。',
  '先看两年期美债收益率有没有提前下行，再看长期实际利率。若长期通胀担忧升温，长债利率仍可能上升。','DGS2'),
  paths:[
   [txStep('实际利率回落','等待未来利润的代价变小',
     '假设长期名义收益率下降，市场要求的通胀补偿变化不大，实际收益率就会下降。安全资产能赚到的实际回报减少，一些投资者会重新比较成长股的吸引力。',
     '美国实际利率只是外部参照。人民币融资成本和持有股票的风险补偿可能走另一条路。','DFII10'),
    txStep('折现率降低','为什么科技股比较敏感？',
     '投资者若也降低对人民币资产的回报要求，未来的利润折成今天的钱就更多。对靠几年后新产品赚钱的企业，这个变化比对近期就能收钱的企业更明显。',
     '如果企业订单转弱，或者投资者要求更高的风险补偿，公司折现率和盈利都可能偏离这个假设。','CNORDER'),
    txStep('估值获支撑','同一笔未来收入，今天更值钱',
     '假设一家公司五年后能收 100 元，自身折现率从 5% 降到 4%，现值从 78.35 元升至 82.19 元。这是估值的一项支撑，股价还要看买入时已经包含多少期待。',
     '这里假设的 1 个百分点变化只用于演算。看科创 50 市盈率时，别忘了核对分母里的盈利。','000688_PE')],
   [txStep('美元吸引力减弱','先看人民币面临的压力',
     '若美元利率相对人民币利率下行，持有美元资产的利息优势可能缩小。人民币贬值压力减轻时，国内政策需要顾虑的汇率约束可能变小。',
     '人民币汇率也受贸易和资金流动影响。国内是否宽松，仍取决于国内需求和物价。','DEXCHUS'),
    txStep('国内债息走低','国债是另一种收息选择',
     '假设国内也有宽松空间，市场下调了未来人民币利率预期，十年国债收益率随之回落。此时如果公司派息稳定，股票分红与债息的差距就拉大了。',
     '中国国债收益率也会受发债规模和配置需求影响。美联储降息不保证这一步发生。','CN10Y'),
    txStep('股息更有吸引力','多出来的是相对吸引力',
     '假设股息率维持 4%，国内十年国债收益率从 2% 降至 1.8%，两者差距从 2 扩大到 2.2 个百分点。愿意承担股票风险的人可能更关注稳定派息。',
     '分红金额并没有增加。还要查企业现金流能否覆盖派息，低波动也不能保证本金安全。','H30269_DY')],
   [txStep('实际利率回落','持有黄金少放弃了一些利息',
     '黄金本身没有票息。若美国长期实际利率下降，放弃能保住购买力的债券、改持黄金所少赚的利息就减少了。',
     '看十年期通胀保值国债收益率。如果通胀补偿比名义利率降得更快，实际利率反而可能上升。','DFII10'),
    txStep('美元金价获支撑','别忘了第二张价签',
     '当持金的机会成本降低，黄金需求可能增加，支撑美元金价。但如果美元同时走弱，相同的美元现在能换到的人民币就少了。',
     '同一重量、同一时点，用美元金价乘以每美元可兑换的人民币。换算涨跌幅时，将两个价格各自的变化倍数相乘，再减去 1。','DEXCHUS'),
    txStep('汇率可能抵消','美元金价涨，人民币金价也能跌',
     '假设美元金价涨 2%，美元兑人民币跌 3%。同样一克黄金的人民币换算价变动为 1.02 × 0.97 − 1 = −1.06%。',
     '示例忽略境内外价差。实际还要核对上金所每克收盘价与基金净值，不能把换算结果当作成交价。','GOLD')]
  ]},
 {name:'衰退担忧',lead:txStep('市场担心衰退','降息也可能传递需求走弱的消息',
   '假设就业和订单走弱，市场把降息理解为应对经济下滑。即使借款成本下降，投资者也会重新估计企业能赚多少钱，并要求更多风险补偿。',
   '看就业、信用利差和订单是否一起恶化。单次降息不能证明已经衰退。','PAYEMS'),
  paths:[
   [txStep('海外需求走弱','便宜的资金补不上失去的客户',
     '若海外客户推迟设备投资，依赖出口的科技企业可能少拿到订单。研发和厂房开支短期内很难同步减少，利润可能比收入降得更快。',
     '国内新订单只提供背景。还要看具体公司的海外收入占比、在手订单和客户预算。','CNORDER'),
    txStep('下调盈利预期','分子缩水，也能盖过降息的好处',
     '估值要把未来现金流折回今天。即使公司折现率下降，若预计能收到的钱下降得更多，今天的估值仍会降低。',
     '如果投资者因不确定性要求更高回报，企业折现率甚至可能不降。可结合信用利差看融资压力。','BAMLH0A0HYM2'),
    txStep('估值仍会承压','折现率低了，现值反而下降',
     '原先五年后收 100 元，按 5% 折现值 78.35 元。现在预计只能收 80 元，即使折现率降到 4%，也只值 65.75 元。',
     '这是单笔现金流的演算。盈利降得快时，即使股价下跌，市盈率也可能上升。','000688_PE')],
   [txStep('资金偏好避险','债息降低可能源自避险',
     '如果国内需求也显疲弱，部分资金会转向偿付相对稳定的国债。债券价格上升时，到期收益率会下降。',
     '国债受追捧时，高股息股票也未必能吸引到同样的资金。企业的分红没有固定承诺。','CN10Y'),
    txStep('检查分红能力','利润减少会挤压分红空间',
     '如果借款人偿债困难，银行可能要多计提损失。如果商品需求减少，周期企业的利润也可能下滑。两者都可能影响可供分配的现金。',
     '检查指数行业构成、利润、现金流和派息计划。仍能稳定分红的企业可能有不同表现。','H30269_DY'),
    txStep('分红优势缩水','过去的高股息率可能高估未来',
     '假设股价维持 100 元，年分红从 4 元降至 2 元，股息率就从 4% 降到 2%。即使债息从 2% 降到 1.8%，两者差距仍从 2 缩至 0.2 个百分点。',
     '低波动描述历史起伏，不能保证未来派息或避免下跌。','H30269_VOL1Y')],
   [txStep('避险需求增加','不确定性带来另一种买盘',
     '担心经济下滑时，一些投资者会想分散股票和信用风险，黄金可能受到关注。若现金非常紧张，也有人会卖金变现。',
     'VIX 观察的是美股预期波动，不能单独判断黄金买盘有多少。','VIXCLS'),
    txStep('美元也可能走强','资金也可能转向美元现金',
     '若机构急需美元偿债，美元需求可能上升。即使美联储降息，美元兑人民币也可能上涨，此时每美元可以换到更多人民币。',
     '美元走强有时还会压制美元金价。要分别核对两个价格。','DEXCHUS'),
    txStep('两项可能叠加','汇率也可能放大涨幅',
     '假设避险买盘推动美元金价涨 2%，美元兑人民币又涨 1%，换算成人民币就是 1.02 × 1.01 − 1 = +3.02%。',
     '这里忽略境内外价差。若市场抛售黄金换现金，第一项也可能转负。','GOLD')]
  ]},
 {name:'市场早有预期',lead:txStep('预期已经兑现','价格可能在公告前就动了',
   '假设市场早已预计降息 25 个基点，未来的利率指引也符合预期。资金此前已经按这个判断交易，公告本身带来的新信息很少。',
   '比较公告前后的利率预期和政策表态。若市场本来期待降 50 个基点，实际降 25 个基点反而可能令人失望。','DGS2'),
  paths:[
   [txStep('实际利率持平','长端可能已经反映了降息',
     '长期债券的价格包含未来许多年的短期利率预期。若政策符合预期，通胀补偿也没变，实际利率就可能变化不大。','留意美债实际利率在公告前是否已经回落。','DFII10'),
    txStep('回报要求不变','估值没有新的利率推动',
     '国内利率、风险偏好和企业经营预期也都不变时，投资者给未来利润打的折扣不会因为公告再变一次。','若国内政策或风险偏好改变，估值仍可能独立变化。','CN10Y'),
    txStep('再看盈利','回到公司能否兑现订单',
     '假设五年后仍收 100 元，公司折现率仍是 5%，今天的价值就仍为 78.35 元。产品销量和实际利润可能成为下一条更重要的消息。','把行业景气和公司财报结合起来，不要从政策方向直接推出股价方向。','CNORDER')],
   [txStep('汇率变化有限','两边的利率预期没有新变化',
     '如果市场早已预期美元利率下降，外汇交易者可能提前调整了持仓。实际降息时，人民币汇率不一定再变。','汇率还受外贸与资本流动影响。','DEXCHUS'),
    txStep('国内债息稳定','国内国债仍按本地条件定价',
     '国内通胀、信贷需求和政策预期若没变，十年期人民币国债收益率也可能基本不变。','中国货币政策有自己的目标。核对人民币国债的实际读数。','CN10Y'),
    txStep('相对吸引力持平','比较的两端都没有变',
     '假设股息率仍是 4%，国债收益率仍是 2%，两者差距还是 2 个百分点。一次预期之内的降息不会凭空增加分红。','未来派息和股价变化才会改变这项比较。','H30269_DY')],
   [txStep('实际利率持平','持金成本没有进一步下降',
     '黄金不付息。若长期实际利率没有继续下降，持有黄金所放弃的实际利息也没有继续减少。','若通胀预期变动，实际利率可能与政策利率反向。','DFII10'),
    txStep('美元汇率稳定','换汇这一步没有额外推动',
     '假设美元金价已在降息前调整，公告后美元兑人民币也不动。同样重量的黄金换回人民币时，就不会多出汇率收益。','确认报价时点相同，避免把两地交易时差看成汇率效果。','DEXCHUS'),
    txStep('关注其他因素','利率之外，供需仍会变',
     '假设美元金价、美元兑人民币都不变，换算价变化为 1 × 1 − 1 = 0%。境内供求仍可能让上金所价格偏离换算价。','看上金所实际成交和基金净值，不能把假设当行情。','GOLD')]
  ]}
]

let txTimer=null,txPlaying=false
const txCount=()=>learning.key?LESSONS[learning.key].chain.length-1:5
const txCursor=()=>learning.key?learning.hop:learning.beat
const txDuration=()=>learning.key?6500:learning.beat===0?5500:9500
const txSet=n=>{learning[learning.key?'hop':'beat']=n}
function txStop(){
 if(txTimer!==null)clearTimeout(txTimer)
 txTimer=null;txPlaying=false
}
function txSchedule(){
 txPlaying=true
 txTimer=setTimeout(()=>{
   if(!txPlaying||page!==5||(!learning.key&&learning.mode!=='flow'))return txStop()
   txSet(Math.min(txCount()-1,txCursor()+1))
   if(txCursor()+1>=txCount())txStop()
   else txSchedule()
   render()
 },txDuration())
}
function txAction(k,x){
 const wasPlaying=txPlaying
 txStop()
 if(page!==5||(!learning.key&&learning.mode!=='flow'))return
 if(k==='txPlay'&&!wasPlaying){
   if(txCursor()===txCount()-1)txSet(0)
   if(typeof setTimeout==='function')txSchedule()
 }
 if(k==='txNext')txSet(Math.min(txCount()-1,txCursor()+1))
 if(k==='txPrev')txSet(Math.max(0,txCursor()-1))
 if(k==='txJump'&&/^\d$/.test(x)&&+x<txCount())txSet(+x)
 if(k==='txCase'&&txCases[+x])learning.txCase=+x
 if(k==='txAsset'&&txAssets[+x]){learning.branch=+x;learning.beat=Math.max(2,learning.beat)}
 if(k==='txNode'&&/^[0-2][2-4]$/.test(x)){
   learning.branch=+x[0];learning.beat=+x[1]
 }
}
document.addEventListener?.('visibilitychange',()=>{
 if(document.hidden&&txPlaying){txStop();render()}
})
globalThis.addEventListener?.('pagehide',()=>{if(txPlaying){txStop();render()}})
function txControls(){
 const i=txCursor(),n=txCount(),last=i===n-1
 const skip=(where,label,stop)=>'<button type="button" data-go="'+where+'"'+(stop?' disabled':'')+'>'+label+'</button>'
 const icon=txPlaying?'M7 5v14m10-14v14':last?'M4 10a8 8 0 1 1 1 7M4 4v6h6':'M6 4v16l13-8Z'
 return '<div class="tx-controls" style="--tx-delay:'+txDuration()+'ms">'+skip('txPrev','上一步',i===0)+
 button('txPlay','<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16" stroke="currentColor" stroke-linejoin="round" fill="'+(txPlaying||last?'none':'currentColor')+'" stroke-width="'+(txPlaying?4:2)+'"><path d="'+icon+'"/></svg>'+(txPlaying?'暂停':last?'重播':i?'继续播放':'播放动画'),'tx-play')+
 skip('txNext','下一步',last)+'<span class="tx-counter">'+(i+1)+' / '+n+'</span>'+
 (txPlaying?'<span aria-hidden="true" class="tx-time tx-time-'+(i%2)+'"></span>':'')+'</div>'
}
function txMetric(l){
 const i=learning.hop
 return '<section class="box pile tx-metric"><div class="between"><h2>变化怎样传下去？</h2><small>一种可能的路径</small></div>'+
 '<ol class="ls-chain">'+l.chain.map((s,j)=>'<li class="'+(j===i?'tx-origin':j===i+1?'tx-arrival':'')+'" style="--order:'+j+'">'+
 button('txJump:'+Math.min(j,l.hops.length-1),esc(s),'tx-metric-node')+'</li>').join('')+'</ol>'+
 '<div class="tx-edge" aria-live="polite"><b>为什么从第 '+(i+1)+' 步到第 '+(i+2)+' 步？</b><p>'+esc(l.hops[i])+'</p></div>'+
 txControls()+'<p>'+esc(l.why)+'</p><aside class="ls-counter"><b>'+lsGlyph('spread')+'容易看错的地方</b><p>'+esc(l.trap)+'</p></aside></section>'
}
function txStage(c){
 const {beat,branch}=learning
 const row=(j,inner)=>'<div class="tx-row '+(beat===j?'tx-now':j<beat?'tx-past':'tx-future')+'">'+inner+'</div>'
 const root=(j,part,glyph)=>row(j,button('txJump:'+j,lsGlyph(glyph)+part.short,'tx-base',beat===j))
 const lines=['M150 0 V3 Q150 11 139 11 H61 Q50 11 50 20 V26','M150 0 V26','M150 0 V3 Q150 11 161 11 H239 Q250 11 250 20 V26']
 const split='<svg class="tx-fork" viewBox="0 0 300 26" preserveAspectRatio="none" aria-hidden="true">'+
 lines.map((d,i)=>'<path class="'+(i===branch?'tx-hot':'')+'" d="'+d+'"/>').join('')+
 '<path class="tx-light" d="'+lines[branch]+'" pathLength="100"/></svg>'
 const columns=txAssets.map(([name,icon],a)=>'<div class="tx-column '+(a===branch?'tx-selected':'')+'">'+
  button('txAsset:'+a,lsGlyph(icon)+name,'tx-asset',a===branch)+c.paths[a].map((s,i)=>
  row(i+2,button('txNode:'+a+(i+2),s.short,'tx-node',beat===i+2&&a===branch))).join('')+'</div>').join('')
 return '<div class="tx-map" data-stage="'+beat+'">'+root(0,txStart,'bank')+root(1,c.lead,'rates')+split+'<div class="tx-branches">'+columns+'</div></div>'
}
// Keep the examples separate from readings, and show the units of each operand.
function txExample(branch,scenario){
 let cells
 if(branch===0){
  const cash=scenario===1?80:100,rate=scenario===2?5:4
  cells=[['五年后收入',cash+' 元'],['年折现率',rate+'%'],['今天的现值',(cash/(1+rate/100)**5).toFixed(2)+' 元']]
 }else if(branch===1){
  const dividend=scenario===1?2:4,bond=scenario===2?2:1.8
  cells=[['股息率',dividend+'%'],['十年国债',bond+'%'],['相差',(dividend-bond).toFixed(1)+' 个百分点']]
 }else{
  const price=scenario===2?0:2,fx=[-3,1,0][scenario]
  const pct=x=>(x<0?'−':x>0?'+':'')+Number(Math.abs(x).toFixed(2))+'%'
  cells=[['美元金价',pct(price)],['美元兑人民币',pct(fx)],['人民币换算价',pct(price+fx+price*fx/100)]]
 }
 return '<div class="tx-example">'+cells.map(([title,val])=>'<div><small>'+title+'</small><strong>'+val+'</strong></div>').join('')+'</div>'
}
function txView(){
 const {beat,branch,txCase}=learning,c=txCases[txCase],item=[txStart,c.lead,...c.paths[branch]][beat]
 const asset=txAssets[branch],all=beat<2
 return '<article class="tx-sheet box"><div class="between tx-heading"><div><small>情景演示 · 示例数字均为假设</small><h2>同样降息，三类资产怎么走？</h2></div>'+
 '<div class="sc-options" role="group" aria-label="切换降息背景">'+txCases.map((x,i)=>button('txCase:'+i,x.name,'',i===txCase)).join('')+'</div></div>'+
 '<div class="tx-body"><section class="tx-canvas'+(txPlaying?' tx-running':'')+'" aria-label="点击节点看原因">'+
 txStage(c)+txControls()+'</section>'+
 '<section class="tx-explain" aria-live="polite" aria-atomic="true"><div class="tx-ident">'+lsGlyph(all?'bank':asset[1])+'第 '+(beat+1)+' 步　·　'+(all?'共同起点':asset[0])+'</div><h2>'+item.title+'</h2>'+
 (beat===4?txExample(branch,txCase):'')+'<p>'+item.why+'</p><div class="tx-check"><h3>这一步什么时候会变？</h3><p>'+item.check+'</p></div>'+
 '<div class="tx-links"><small>查指标</small>'+learnButton(item.key)+'</div></section></div>'+
 '<p class="tx-hint">点任一节点看原因。切换降息背景，可以比较同一步的不同结果。箭头表示可能的影响，市场可能提前反应。</p></article>'+
 '<div class="between"><h2>把最后一步算清楚</h2><small>用假设数值做对照</small></div>'+
 '<section class="tx-further">'+txAssets.map(([name,icon,idx],a)=>button('course:'+idx,lsGlyph(icon)+'<span><b>'+name+'</b><small>'+['折现率与未来收入','股息与国债收益率','金价与汇率'][a]+'</small></span>›','tx-card')).join('')+'</section>'+
 '<details class="box tx-reading"><summary>机制依据与适用范围</summary><p>演示把可能同时发生的变化分步拆开。美元利率只能提供外部参照，国内利率、汇率、利润与派息要分别核实。点开指标可查真实观测日，不能把异步数据当作同一事件的因果证据。</p>'+
 '<div class="flex">'+[
 ['https://www.federalreserve.gov/monetarypolicy/monetary-policy-what-are-its-goals-how-does-it-work.htm','美联储 · 利率与预期'],
 ['https://www.federalreserve.gov/pubs/ifdp/2005/844/ifdp844.htm','美联储研究 · 跨国股价传导'],
 ['https://www.pbc.gov.cn/zhengcehuobisi/125207/125227/125957/4883187/487332be0c8c434aa096b8f5b8c9d66d/2023051516242315765.pdf#page=54','人民银行 · 内外平衡'],
 ['https://oss-ch.csindex.com.cn/static/html/csindex/public/uploads/indices/detail/files/zh_CN/H30269_Index_Methodology_cn.pdf','中证指数 · 红利低波'],
 ['https://www.chicagofed.org/publications/chicago-fed-letter/2021/464','芝加哥联储 · 黄金定价'],
 ['https://www.sge.com.cn/cpfw/Au9999','上金所 · 人民币报价']
 ].map(x=>link(...x)).join('')+'</div></details>'
}
