// Each path describes a hypothetical mechanism. Numbers here never come from a live quote.
const studyPaths=[
 {topic:'物价与涨幅',title:'通胀降了，为什么买菜还更贵？',lead:'你付的是今天的价格。新闻里说的，往往是价格涨得有多快。',
  steps:[['CNCPI','先看价签','假设同一篮菜连续三年同月卖 100、110、115.5 元。第二年涨 10%，第三年只涨 5%，但你还得多付 5.5 元。'],
  ['CPIAUCNS','选对参照物','同比跟去年同月比，环比跟上月比。同比涨幅从 10% 降到 5%，叫下降 5 个百分点。单看同比，算不出本月比上月贵多少。'],
  ['CNPPI','沿着账单往上找','出厂价像工厂开给商家的发票，消费价像你拿到的小票。中间还有房租、运输和商家利润，两张单据未必同涨。']],
  other:'如果去年同期恰逢菜价暴涨，今年即使每个月都在涨，同比涨幅也可能缩小。这叫基数效应。菜篮只是类比，CPI 还包含很多商品和服务。',
  q:'一份早餐从 10 元涨到 11 元，次年同月仍卖 11 元。次年同比是多少？',choices:['0%，价格持平','10%，比最初贵 1 元'],correct:0,answer:'同比只跟上年同月比。11 ÷ 11 − 1 = 0，价格没有回到 10 元。'},
 {topic:'美联储与 A 股',title:'美联储降息，为什么 A 股科技还会跌？',lead:'给一家未来才赚钱的公司估价，要看两件事。等这笔钱的代价有多高？到时它还能赚多少？',
  steps:[['DFEDTARU','从隔夜借款开始','美联储先影响美元隔夜资金成本。投资者若早就料到降息，股价可能在公告前已经动过。'],
  ['DFII10','再看长期利率','假设五年后确定收到 100 元。按每年 5% 折回今天约值 78.35 元，按 3% 则值 86.26 元。降息若没有带动长期实际利率下行，这股助力可能很弱。'],
  ['DEXCHUS','跨过汇率这一关','若美元资产相对吸引力下降，人民币贬值压力可能缓和，海外资金承担汇率风险的顾虑可能减少。资金是否买 A 股还取决于预期回报。'],
  ['CNORDER','回到公司的订单','假如降息是因为海外需求变弱，出口企业的订单可能减少。未来赚的钱少了，足以抵消利率下降带来的好处。国内订单只能提供背景，还要查公司合同。']],
  other:'若通胀降温、就业仍稳，国内科技企业订单也在增长，估值和盈利就有机会同时改善。美债实际利率只是一个参照，不能直接拿来给 A 股公司折现。',
  q:'同样按 3% 折现，五年后预计只能收到 80 元。与最初 100 元按 5% 折现相比呢？',choices:['利率更低，现值一定更高','现值反而更低'],correct:1,answer:'80 ÷ 1.03⁵ 约为 69.01 元，低于原来的 78.35 元。降息能减轻等待成本，无法保证未来利润。',
  event:'2024-09-18',ref:['https://www.federalreserve.gov/monetarypolicy/monetary-policy-what-are-its-goals-how-does-it-work.htm','美联储 · 政策怎样影响经济']},
 {topic:'信用与订单',title:'钱更多了，为什么生意还没好起来？',lead:'想象一家面馆。账户里有钱、愿意借钱开分店、顾客排起长队，是三个不同的场景。',
  steps:[['CNM2','先看存款','M2 包含现金和多种存款。居民把钱留在定期账户，钱仍计入 M2，却未必变成餐桌上的一碗面。'],
  ['CNTSF','再看谁拿到了钱','社融存量看实体经济从金融体系获得的融资余额。若增长主要来自政府发债，不能据此认定面馆老板正在扩张。'],
  ['CNORDER','最后找订单','制造业新订单相当于工厂的订货簿。指数从 48 回到 49，收缩有所缓和，仍在 50 以下。像是少退了几桌，还没有开始加桌。']],
  other:'即使订单变多，若靠大幅降价才拿到订单，利润也可能变少。看 A 股制造企业，还要再核对出厂价、毛利和回款。',
  q:'社融存量同比从 9% 放慢到 7%，能说明什么？',choices:['余额比去年同期少了','余额仍比去年同期高，增长放慢'],correct:1,answer:'同比为正说明余额比去年同期高。增速下降 2 个百分点，并不能说明企业本月还的钱比借的钱多。',
  ref:['https://www.stats.gov.cn/hd/lyzx/zxgk/202305/t20230531_1940288.html','国家统计局 · PMI 如何读']},
 {topic:'红利与国债',title:'股息率变高，分到手的钱一定变多吗？',lead:'把股票想成出租房。房租没涨，只要房价下跌，租金回报率也会上升。',
  steps:[['H30269_DY','拆开分子和分母','假设每股分 4 元，股价 100 元时股息率为 4%。股价跌到 80 元，按原分红算就成了 5%，持有一股的人仍然只分 4 元。'],
  ['CN10Y','找同一天的参照','假设同日十年国债收益率为 2%，两者差 3 个百分点。这笔差距要补偿分红不稳定和股价下跌的风险。'],
  ['H30269_VOL1Y','检查底仓能否承受波动','过去一年起伏较小，不能保证明年也平稳。再查行业是否集中、公司的现金能否覆盖分红。']],
  other:'如果下一年每股只分 2 元，以 80 元股价计算，股息率就剩 2.5%。还要查分红来自持续经营，还是一次性卖资产。',
  q:'股价跌了 20%，每股分红也降了 20%。同口径股息率怎么变？',choices:['不变','提高 20%'],correct:0,answer:'3.2 ÷ 80 和 4 ÷ 100 都是 4%。比率相同，每股分到的钱却少了。',
  ref:['https://oss-ch.csindex.com.cn/static/html/csindex/public/uploads/indices/detail/files/zh_CN/H30269_Index_Methodology_cn.pdf','中证指数 · 红利低波动编制方案']},
 {topic:'情绪与风险',title:'恐慌指标突然升高，离底部还有多远？',lead:'给车买保险时，暴雨将至会让保险更贵。保费能提醒你路况危险，却报不出雨几点停。',
  steps:[['VIXCLS','先看预期波动','VIX 从标普 500 期权价格推算未来约 30 天的预期波动，并按年率表示。读数高意味着市场预计起伏大，上下两个方向都有可能。'],
  ['BAMLH0A0HYM2','再看借钱难不难','信用较弱的企业发债，要比基准多付多少利息？若利差持续扩大，担忧可能已从股价传到企业融资。'],
  ['SSE_BAL','核对是否传到本地','再查沪市融资余额是否连续回落。它只反映一部分借款交易，不能代替全部 A 股，更无法单独证实强平。']],
  other:'若 VIX 迅速回落、信用利差平稳，可能只是一场短暂的事件冲击。若利差持续走高、订单转弱，企业盈利风险仍值得跟踪。',
  q:'VIX 读到 30，哪句话成立？',choices:['未来一个月预计下跌 30%','它描述波动大小，不能定方向'],correct:1,answer:'年化波动和一个月的实际跌幅是两回事。一个高读数可以提醒复核，不能给出抄底日期。',event:'2020-03-16'},
 {topic:'资金与持仓',title:'融资买入很多，为什么欠款还变少了？',lead:'把沪市融资当作一本借款账。一天借了多少是流量，收盘还欠多少是存量。',
  steps:[['SSE_BUY','看新借款','假设昨天还欠 100 亿元，今天借钱买入 30 亿元。先别急着把 30 亿当成净增加。'],
  ['SSE_REPAY','扣掉当天还款','当天偿还 35 亿元，既可能直接拿现金还，也可能卖出股票再还。'],
  ['SSE_BAL','算收盘欠款','100 + 30 − 35 = 95 亿元。融资买入很活跃，余额反而减少 5 亿元。不能由此反推全市场流出了 5 亿元。']],
  other:'美股期货的机构净持仓算的是多单减空单，单位是手。它是另一份账。空单减少也能让净多增加，不能与沪市的亿元直接相加。',
  q:'期货多单不变，空单从 50 手减到 30 手。净持仓怎么变？',choices:['增加 20 手','不变，因为没有新增多单'],correct:0,answer:'减去的数少了 20，差额就多了 20。先问净值变化来自哪一边，再讨论机构看法。',extra:'COT_ES'},
 {topic:'黄金与汇率',title:'国际金价上涨，人民币金价会跌吗？',lead:'把海外黄金的美元价签换成人民币，要过两道关。先看金子本身，再看美元值多少人民币。',
  steps:[['DFII10','第一关，持有黄金的代价','黄金本身不付利息。美国实际利率下降，放弃的利息变少，美元金价可能得到支持。避险需求也会改变结果。'],
  ['DEXCHUS','第二关，把美元换回来','每美元能换到的人民币变少，意味着人民币升值。同样价值 100 美元的黄金，换回的人民币也会变少。'],
  ['GOLD','最后看本地成交','先把国际报价换算到同一重量、同一时点，再乘汇率。境内供求仍会让上金所的成交价与换算结果有差异。']],
  other:'若国际金价上涨时人民币反而贬值，两者就可能同向推高人民币金价。黄金 ETF 还要单独看基金净值与场内成交价。',
  q:'假设美元金价涨 2%，每美元能换的人民币少 3%。忽略其他影响，换算价怎么变？',choices:['涨 5%','跌约 1.06%'],correct:1,answer:'两张价签要相乘。1.02 × 0.97 − 1 = −1.06%。汇率变化抵消了金价的上涨。',ref:['https://www.sge.com.cn/cpfw/Au9999','上金所 · Au99.99 合约']},
 {topic:'商品与期货',title:'油价涨了，是生意好，还是油变少了？',lead:'菜市场的鱼突然涨价。可能是买鱼的人多了，也可能是渔船因台风没出海。两种原因对餐馆的含义很不同。',
  steps:[['DCOILWTICO','先观察现货','WTI 现货涨价，可能源于工厂和货车用油增多，也可能源于供应中断。涨价本身无法区分两者。'],
  ['CNORDER','去需求端找证据','若国内新订单和铜价也持续改善，制造需求回暖的解释更有力。要判断全球供需，还得继续查产量、库存和其他地区的需求。'],
  ['COT_OIL','分清价格和仓位','期货约定未来的交易，持仓是还没平掉的合约。资金净多上升，也可能只是原先押下跌的人退出。']],
  other:'如果油价上涨而订单转弱，先检查供应冲击。卖油的企业可能受益，用油的企业若不能涨价转嫁成本，利润反而会被挤压。',
  q:'周五读到周二的期货持仓，能据此判断周四谁在买油吗？',choices:['不能，统计日早于周四','能，报告周五才发'],correct:0,answer:'常规周报通常在美国周五公布此前周二的快照。节假日可能调整，读数据要分清统计日和发布日期。',extra:'PCOPPUSDM',
  ref:['https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm','CFTC · 持仓报告口径']},
 {topic:'场内标普 ETF',title:'标普没跌，为什么场内 ETF 会亏钱？',lead:'一盒商品有两张价签。里面的东西值多少，叫净值。大家在交易所愿意出多少钱买这盒东西，叫成交价。',
  steps:[['SP500','先看盒子里的资产','标普 500 价格指数用美元计价，不含股息再投资。基金还会受到分红、费用和跟踪误差的影响。'],
  ['DEXCHUS','再看人民币净值','没做汇率对冲时，即使美元资产原地不动，每美元能换的人民币减少，人民币净值也可能下降。'],
  [null,'最后看折溢价','净值假设为 1 元，你出 1.05 元成交，多出的 5% 叫溢价。如果净值没变，溢价却消失，卖出只收回 1 元。']],
  other:'中美交易时间错开。拿今天的成交价直接比旧净值，可能把隔夜涨跌误当成溢价。需要核对同一基金的估值时间、申购限制和管理人公告。',
  q:'以 1.05 元买入，1 元卖出，忽略费用，实际亏多少？',choices:['恰好 5%','约 4.76%'],correct:1,answer:'亏了 0.05 元，除以买入成本 1.05 元才是亏损比例。溢价以净值为分母，回报率以买入成本为分母。',
  ref:['https://etf.sse.com.cn/fund/learning/download/c/10055615/files/a371f469feb8445291f9ed2624fa879a.pdf','上交所 · 跨境 ETF 风险']}
]
// Plain-language definitions for terms used in the worked examples.
const learnWords=[
 ['同比与环比','CNCPI','同比找去年同一段时间，环比找紧挨着的上一段。比较今年三月的账单，前者看去年三月，后者看今年二月。'],
 ['基点与百分点','DFEDTARU','利率从 2% 升到 2.25%，提高了 0.25 个百分点，也就是 25 个基点。若算相对于原利率的涨幅，则是 12.5%。'],
 ['基数效应','CPIAUCNS','增速要用过去的数作分母。去年如果异常高，今年恢复正常后，同比数字可能显得特别低。'],
 ['季节调整','PAYEMS','把每年重复出现的节日、开学等规律性影响尽量扣掉。比如假期前商店经常招人，调整后更容易看出今年多招了多少。'],
 ['存量与流量','SSE_BAL','水箱里现在有几升是存量，今天流入、流出几升是流量。要比较同一口径的进出，才能解释水位为什么变。'],
 ['信用与利差','BAMLH0A0HYM2','信用涉及借款人能否按时还本付息。利差是两种利率的差距。公司借款比同期国债多付的利息，可部分反映投资者担心它还不上钱。'],
 ['名义利率与实际利率','DFII10','名义利率看账户里多了多少钱，实际利率关心多买得起多少东西。假设利息 5%、物价涨 2%，购买力增加约 2.94%，算法是 1.05 ÷ 1.02 − 1。'],
 ['折现与现值','DGS10','把未来的钱换算成今天的钱，叫折现。假设每年回报 5%，今天的 100 元一年后能变成 105 元。反过来，一年后的 105 元现值就是 100 元。'],
 ['债券与到期收益率','CN10Y','债券像写着还款日期的借条。买入价格和未来每次收款，共同决定到期收益率。相同的借条买得越贵，算出的收益率越低。'],
 ['估值与市盈率','000300_PE','估值在问一门生意值多少钱。简化看，花 100 元买下过去一年赚 5 元的生意，市盈率为 20 倍。未来利润会变，20 倍不能当作回本期限。'],
 ['股息与现金流','H30269_DY','股息是公司分给股东的钱。现金流是钱实际流入流出的记录。卖货记了收入却没收到货款，账上有利润，手头也可能没钱分。'],
 ['杠杆与强平','SSE_BUY','自有 100 元再借 100 元，买入 200 元资产。资产跌 10%，本金就少 20%，暂不计利息。担保不足又未及时补足时，可能被强制卖出。'],
 ['波动率与回撤','000300_VOL1Y','波动率看收益率上下起伏有多大，回撤看从之前高点跌了多少。从 100 跌到 80，回撤是 20%，要再涨 25% 才能回到 100。'],
 ['期权与隐含波动率','VIXCLS','期权像花钱买一项按约定价格交易的权利。把市场愿意付的权利金代回定价公式，倒推出来的波动幅度叫隐含波动率。它不直接告诉你方向。'],
 ['现货与期货','DCOILWTICO','现货好比按现在的价格买货，近期交收。期货是交易所的标准化合约，约定未来交割或结算，很多人会在到期前平仓。'],
 ['多头、空头与净持仓','COT_ES','多头通常受益于价格上涨，空头通常受益于价格下跌。某类交易者的多头手数减空头手数，得到该类净持仓。它可以为负。'],
 ['汇率与对冲','DEXCHUS','假设三个月后收美元，今天提前锁定兑换价，就减少了人民币升值带来的损失，也可能放弃美元涨价的好处。这就是用另一笔交易抵消部分风险。'],
 ['指数、ETF 与折溢价','SP500','指数是一套衡量一篮子资产表现的规则和读数。ETF 是能在交易所买卖的基金。成交价高于同一时点每份净值叫溢价，低于它叫折价。']
]
const pathWords=[[0,1,2,3],[1,6,7,8],[4,5],[8,9,10],[5,12,13],[4,11,15],[6,16],[14,15],[16,17]]
function learnGloss(words,open=false){
 if(!words.length)return ''
 return '<details class="box ls-gloss"'+(open?' open':'')+'><summary>基础词速查　·　'+(words.length>5?words.length+' 个常用概念':words.map(w=>esc(w[0])).join('、'))+'</summary><dl>'+
 words.map(([term,k,copy])=>'<div><dt>'+esc(term)+'</dt><dd>'+esc(copy)+' '+learnButton(k,'相关指标')+'</dd></div>').join('')+'</dl></details>'
}
let learning={beat:0,branch:0,txCase:0,hop:0,mode:'path',path:0,demo:0,key:'',filter:-1,query:'',answer:-1}
const learnGroup=k=>keys.findIndex(list=>list.includes(k))
const learnSeries=k=>D[k].restricted?'仅来源链接':labelDate(k)
const learnTip=k=>esc(D[k].name+' · '+(D[k].restricted?'':show(k)+' · ')+learnSeries(k))
const learnNum=n=>String(n+1).padStart(2,'0')
const learnName=()=>learning.key?D[learning.key].name:learning.mode==='index'?'指标词典':learning.mode==='flow'?'传导动画':studyPaths[learning.path].topic
const learnAliases={...mkAliases,CPIAUCNS:'美国通胀 消费物价',CNTSF:'社会融资规模',CNM2:'广义货币',CNM1:'狭义货币',CNORDER:'PMI 订单',CNCPI:'中国通胀 居民消费',DFEDTARU:'美联储 加息 降息 政策利率 Fed',DFII10:'实际收益率 TIPS 美债',T10Y2Y:'倒挂 美债',VIXCLS:'恐慌指数 风险 情绪',BAMLH0A0HYM2:'信用风险 高收益债',DEXCHUS:'汇率 美元人民币 人民币升值',GOLD:'黄金 上海金 金价',DCOILWTICO:'油价',CBBTCUSD:'BTC 币价',PCOPPUSDM:'铜价',PAYEMS:'非农就业',CNLPR5:'房贷'}
const learnFind=q=>q.toLowerCase().replace(/[\s._·/\-]/g,'')
function learnMatches(){
 const filter=learning.filter,terms=learning.query.trim().split(/\s+/).map(learnFind).filter(Boolean)
 return (keys[filter]||keys.flat()).filter(k=>{
   const text=learnFind([k,D[k].name,learnAliases[k]||'',mkAliases[k]||'',k.startsWith('COT_')?'CFTC 期货机构聪明钱':'',k.endsWith('_DY')?'分红股息高股息':'',k.includes('_VOL')?'波动率':''].join(' '))
   return terms.every(t=>text.includes(t))
 })
}
function learnList(){
 const result=learnMatches(),q=learnFind(learning.query),words=learnWords.filter(([term])=>learnFind(term).includes(q))
 return learnGloss(words,!!q)+'<div class="between"><small role="status">找到 '+result.length+' 项指标</small>'+((learning.query||learning.filter!==-1)?button('clean','清除筛选','slim'):'')+'</div>'+
 (result.length?'<div class="ls-cards">'+result.map(k=>button('learn:'+k,
 '<span class="between"><small>'+esc(groups[learnGroup(k)])+'　/　'+k+'</small><b aria-hidden="true" title="'+learnTip(k)+'">↗</b></span><strong class="ls-named">'+metricIcon(k)+esc(D[k].name)+'</strong><span>'+esc(LESSONS[k].meaning)+'</span><span class="between ls-note"><b>'+(D[k].restricted?'查看来源':show(k))+'</b><small>'+esc(learnSeries(k))+'</small></span>','ls-card')).join('')+'</div>':
 (words.length?'':'<p class="fact">当前范围没有匹配项。试试清除筛选，或搜索「股息率」「VIX」「非农」。</p>'))
}
function learnIndex(){
 return '<section class="box pile"><label class="ls-search">查找指标与概念<input id="ls-query" type="search" autocomplete="off" maxlength="64" placeholder="试试 CPI、股息率、非农、折现" value="'+esc(learning.query)+'"></label>'+
 '<div class="filter ls-group">'+['全部',...groups].map((n,i)=>button('shelf:'+(i-1),n,'',learning.filter===i-1)).join('')+'</div></section><section class="pile" id="ls-results">'+learnList()+'</section>'
}
ROOT.addEventListener('input',e=>{
 if(e.target.id!=='ls-query')return
 learning.query=e.target.value
 $('#ls-results').innerHTML=learnList()
})
function learnButton(k,label){
 return button('learn:'+k,'<span title="'+learnTip(k)+'">'+esc(label||D[k].name)+' ›</span>','ls-link')
}
// Link the reasoning back to dated observations. Never mix two release dates.
function learnWorked(p){
 let day='',text='',ids=[]
 if(p===5){
   ids=['SSE_BAL','SSE_BUY','SSE_REPAY']
   if(!ids.every(k=>s(k).length&&date(k)===date(ids[0])&&!D[k].error))return ''
   day=date(ids[0])
   const amount=v('SSE_BUY')-v('SSE_REPAY')
   const cash=x=>fmt(x,2)+' 亿元'
   text='同一天，沪市融资买入 '+cash(v('SSE_BUY'))+'，偿还 '+cash(v('SSE_REPAY'))+'。两者相减，融资净额约为 '+cash(amount)+'。收盘后仍欠 '+cash(v('SSE_BAL'))+'。前面算的是当天变化，最后一个数才是余额。'
 }else if([0,1,2,4].includes(p)){
   const k=({0:'CNCPI',1:'DFII10',2:'CNORDER',4:'VIXCLS'})[p],points=s(k)
   if(points.length<2||D[k].error)return ''
   const [before,a]=points.at(-2),[after,b]=points.at(-1),month=D[k].freq==='M'
   if(mkGap(before,after,D[k].freq))return ''
   ids=[k]
   day=mkStamp(before,month)+' → '+mkStamp(after,month)
   const delta=b-a,abs=Math.abs(delta),verb=delta>0?'上升':'下降'
   const change=(unit,scale=1)=>delta===0?'保持不变':verb+fmt(abs*scale,2)+' '+unit
   const label=x=>D[k].unit==='指数'?fmt(x):show(k,x)
   const start=D[k].name+'，前值为 '+label(a)+'，后值为 '+label(b)+'。'
   if(p===0)text=start+'同比增速'+change('个百分点')+'。后一个月的价格水平'+(b>0?'仍高于':b<0?'低于':'持平于')+'上年同月。两个月各有自己的比较基准。'
   if(p===1)text=start+'实际利率'+change('个基点',100)+'。这是市场给十年期通胀保值国债的定价变化，不能由此认定美联储调整了政策利率。'
   if(p===2)text=start+'后一个月'+(b>50?'高于 50，反映订单总体扩张':b<50?'低于 50，反映订单总体收缩':'处在 50，扩张与收缩大致平衡')+'。指数与 50 的差距不能当作订单金额的增速。'
   if(p===4)text=start+'VIX '+change('点')+'。要判断标普 500 同期涨跌，还得另查指数本身。'
 }else return ''
 return '<aside class="fact pile ls-worked"><div class="between"><b>用看板数据练一次</b><small>'+esc(day)+(fresh(...ids)?'':' · 历史读数，时效待复核')+'</small></div><p>'+esc(text)+'</p><div class="flex">'+ids.map(k=>button('metric:'+k,'看图 · '+esc(D[k].name)+' ›','ls-link')).join('')+'</div></aside>'
}
function learnPath(){
 const p=learning.path,c=studyPaths[p],a=learning.answer
 const ev=c.event&&EV.findIndex(e=>e.day===c.event)
 const extra=(ev>=0?button('caseOf:'+ev,'回看 '+EV[ev].day+' 政策事件 →','slim'):'')+(c.extra?learnButton(c.extra):'')+(c.ref?link(...c.ref):'')
 return '<div class="ls-grid"><section class="ls-rail box"><h2>课程目录</h2><div class="ls-toc">'+
 studyPaths.map((o,i)=>button('course:'+i,lessonIcon(i)+'<span>'+o.topic+'</span><small>'+learnNum(i)+'</small>','ls-jump',p===i)).join('')+'</div></section>'+
 '<article class="ls-read pile"><div class="ls-paper box pile">'+lessonCover(p,c)+([1,3,6].includes(p)?button('watchFlow:'+([1,3,6].indexOf(p)),lsGlyph('trend')+'看动画 · 降息如何影响'+txAssets[[1,3,6].indexOf(p)][0]+' ›','tx-cta'):'')+lessonLab(p)+
 '<section class="ls-steps"><h3>一步步看懂</h3><ol class="ls-thread">'+c.steps.map(([k,t,copy],i)=>'<li><details'+(i?'':' open')+'><summary>'+t+'</summary><p>'+copy+'</p></details>'+(k?learnButton(k):'')+'</li>').join('')+'</ol></section>'+
 '<aside class="ls-counter"><b>'+lsGlyph('spread')+'换个条件再想想</b><p>'+c.other+'</p></aside>'+
 (extra?'<div class="flex ls-more">'+extra+'</div>':'')+'</div>'+
 learnWorked(p)+learnGloss(pathWords[p].map(i=>learnWords[i]))+'<section class="box pile ls-check"><b class="ls-quiz">'+lsGlyph('orders')+'随堂一问</b><h3>'+c.q+'</h3><div class="half">'+c.choices.map((x,i)=>button('answer:'+i,(i?'B':'A')+'　'+x,'slim',i===a)).join('')+'</div>'+
 '<div aria-live="polite">'+(a<0?'':('<div class="'+(a===c.correct?'callout':'ls-counter')+'"><b>'+(a===c.correct?'答对了':'再看一步，选 '+(c.correct?'B':'A'))+'</b><p>'+c.answer+'</p></div>'))+'</div>'+
 '<div class="between"><small>'+learnNum(p)+' / '+learnNum(studyPaths.length-1)+'</small>'+(p<studyPaths.length-1?button('course:'+(p+1),'下一课 · '+studyPaths[p+1].topic+' →','ls-next'):button('school:index','继续查指标 →','ls-next'))+'</div></section></article></div>'
}
function learnRelated({key:k,why}){
 return button('learn:'+k,'<strong class="ls-named">'+metricIcon(k)+esc(D[k].name)+'　›</strong><span>'+esc(why)+'</span><span class="between ls-note"><b>'+(D[k].restricted?'查看来源':show(k))+'</b><small>'+esc(learnSeries(k))+'</small></span>','ls-card')
}
function learnDetail(k){
 const a=D[k],l=LESSONS[k],points=s(k).slice(-60),freq={M:'月度',D:'日度',W:'周度'}[a.freq]
 const r=studyPaths.findIndex(p=>p.steps.some(([id])=>id===k)||p.extra===k)
 const view=a.restricted?'<div class="fact">本项只提供官方入口。请在来源页核对原值与日期。</div>':
 '<div class="between"><strong class="ls-value">'+show(k)+'</strong>'+flag(esc(learnSeries(k)),!fresh(k))+'</div>'+
 chart(points,{key:k,step:isStep(k),label:a.name})
 return '<article class="ls-open pile"><div class="ls-pair"><section class="box pile ls-concept"><small>'+esc(groups[learnGroup(k)])+'　/　'+k+'</small><h1 class="ls-named">'+metricIcon(k)+esc(a.name)+'</h1><p>'+esc(l.meaning)+'</p>'+
 '<div class="callout"><b>打个比方 · 教学示例</b><p>'+esc(l.analogy)+'</p></div><h3>数字变了，说明什么？</h3><p>'+esc(l.signal)+'</p></section>'+
 '<section class="box pile ls-data"><div class="between"><h3>看板观测</h3><small>'+freq+' · '+esc(a.unit)+(points.length>1?' · 近 '+points.length+' 期':'')+'</small></div>'+view+
 '<div class="between ls-more">'+button('metric:'+k,a.restricted?'查看来源与口径 →':'完整图表与口径 →','slim')+'<span>'+source(k)+'</span></div></section></div>'+
 txMetric(l)+
 '<div class="between"><h2>再看两个指标</h2><small>各自按观测日展示，比较前请先对齐日期</small></div><section class="half">'+l.links.map(learnRelated).join('')+'</section>'+
 (r<0?'':('<div class="between">'+button('course:'+r,'回到情景课 · '+studyPaths[r].title,'ls-link')+'</div>'))+'</article>'
}
function learnHome(){
 return '<header class="between ls-top">'+(learning.key?'<h2>金融课堂</h2>':'<h1>金融课堂</h1>')+
 '<div class="flex ls-mode">'+button('school:path','情景课 · '+studyPaths.length,'',!learning.key&&learning.mode==='path')+button('school:flow','传导动画','',!learning.key&&learning.mode==='flow')+button('school:index','指标词典 · '+keys.flat().length,'',!learning.key&&learning.mode==='index')+'</div></header>'+
 (learning.key?learnDetail(learning.key):learning.mode==='index'?learnIndex():learning.mode==='flow'?txView():learnPath())
}
function learnRoute(k,x){
 if(k==='watchFlow'&&txAssets[+x]){learning.branch=+x;learning.beat=0;learning.txCase=0;k='school';x='flow'}
 if(k==='learn'&&Object.hasOwn(LESSONS,x)){learning.key=x;learning.hop=0;page=5;return true}
 if(k==='school'&&['index','path','flow'].includes(x)){learning.mode=x;learning.key='';page=5;return true}
 if(k==='course'&&studyPaths[+x]){learning.path=+x;learning.demo=0;learning.mode='path';learning.key='';learning.answer=-1;page=5;return true}
 if(k==='caseOf'&&EV[+x]){eventIdx=+x;eventK='DGS10';page=2;return true}
 if(k==='demo'&&sceneChoices[learning.path][1][+x])learning.demo=+x
 if(k==='answer'&&['0','1'].includes(x))learning.answer=+x
 if(k==='shelf'&&(+x===-1||keys[+x]))learning.filter=+x
 if(k==='clean'){learning.query='';learning.filter=-1}
 return false
}
// Public classroom links may only select known metric IDs or lesson numbers.
function learnStart(){
 if(globalThis.location?.hash==='#managers'){page=6;return}
 if(globalThis.location?.hash==='#learn/flow')return learnRoute('school','flow')
 const match=/^#learn(?:\/([A-Z0-9_]+))?$/.exec(globalThis.location?.hash||'')
 if(globalThis.location?.hash==='#learn/index')return learnRoute('school','index')
 if(!match)return
 if(!match[1])page=5
 else if(Object.hasOwn(LESSONS,match[1]))learnRoute('learn',match[1])
 else if(/^\d+$/.test(match[1]))learnRoute('course',String(+match[1]-1))
}
