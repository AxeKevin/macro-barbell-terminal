const ROOT=document.getElementById('jbdesk'), $=q=>ROOT.querySelector(q), E=createEngine(D,DAY), {v,date,s,age,tail,num,usable,check,plan}=E
const groups=['利率与汇率','通胀与就业','中国经济','指数估值','资金与持仓','跨资产']
const keys=[['DFEDTARU','DGS10','DGS2','T10Y2Y','DFII10','CN10Y','CN30Y','CNLPR1','CNLPR5','DEXCHUS','DEXJPUS','DTWEXBGS','IORB','SOFR'],['PCEPILFE','CPIAUCNS','PPIFID','PAYEMS','UNRATE','SAHMREALTIME','ICSA'],['CNPMI','CNORDER','CNM1','CNM2','CNTSF','CNCPI','CNPPI','CNUNRATE'],Object.keys(D).filter(k=>/^(H30269|000300|000688|931743|980092)_/.test(k)),['SSE_BAL','SSE_BUY','SSE_REPAY','WALCL','COT_ES','COT_GOLD','COT_OIL','COT_SOY','COT_CU','COT_BTC'],['SP500','VIXCLS','BAMLH0A0HYM2','GOLD','CBBTCUSD','DCOILWTICO','PSOYBUSDM','PCOPPUSDM']]
let page=0,asset=1,mode=0,group=0,metric='DFII10',eventIdx=0,eventK='DGS10'
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=(x,d=2)=>num(x)?x.toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d}):'—', sign=(x,d=2)=>num(x)?(x>0?'+':'')+fmt(x,d):'—'
const precision=k=>['CN10Y','CN30Y','DEXCHUS','DTWEXBGS'].includes(k)?4:['PAYEMS','WALCL','ICSA'].includes(k)||k.startsWith('COT_')?0:2
const show=(k,y=v(k))=>fmt(y,precision(k))+(num(y)?D[k].unit:'')
const dt=k=>D[k]?.restricted?'仅来源链接':date(k)?(D[k].freq==='M'&&date(k).endsWith('-01')?date(k).slice(0,7):date(k)):'无观测'
const link=(u,t)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+' ↗</a>'
const button=(act,label,cl='',on)=>'<button type="button" data-go="'+act+'" class="'+cl+(on?' sel':'')+'" '+(on===undefined?'':'aria-pressed="'+on+'"')+'>'+label+'</button>'
const flag=(x,w=false)=>'<span class="flag'+(w?' warn':'')+'">'+x+'</span>'
const row=(x,y,z)=>'<div class="act"><strong>'+x+'</strong><strong>'+y+'</strong><span>'+z+'</span></div>'
const source=k=>link(D[k].url,D[k].source)+(D[k].releases?.[date(k)]?'　'+link(D[k].releases[date(k)][1],D[k].releases[date(k)][0]+' 发布'):'')
const isStep=k=>['DFEDTARU','CNLPR1','CNLPR5','IORB'].includes(k)
const chart=(p,opt={})=>{
 if(!p.length)return '<div class="fact sml">缺少可显示的观测值。</div>'
 if(p.length<2)return '<div class="fact sml">此项仅有一期观测，保留原值。</div>'
 const {mini=false,dark=false,mark='',marks=[],monthly=false,step=false,label='趋势'}=opt
 let W=mini?126:Math.max(260,Math.min(990,ROOT.clientWidth-(dark&&ROOT.clientWidth>625?Math.round(ROOT.clientWidth*.61):dark?66:68))),H=mini?34:dark?125:190
 let l=mini?2:6,r=mini?W-2:W-6,t=mini?4:21,b=mini?H-4:H-24,lo=Math.min(...p.map(x=>x[1])),hi=Math.max(...p.map(x=>x[1]))
 let X=d=>l+(r-l)*(Date.parse(d)-Date.parse(p[0][0]))/(Date.parse(p.at(-1)[0])-Date.parse(p[0][0])),Y=y=>hi===lo?(b+t)/2:b-(b-t)*(y-lo)/(hi-lo)
 let c=dark?'#9ae5bb':'var(--accent)',txt=dark?'#c3dfdf':'var(--sub)',gid='jbfill'+(++chart.seq)
 let line='',circles='',gap=false
 for(let i=0;i<p.length;i++){
 let [d,y]=p[i],x=X(d),a=Y(y),g=i>0&&Date.parse(d)-Date.parse(p[i-1][0])>864e5*(monthly?42:18);gap=gap||g
 if(step&&i>0&&!g)line+='H'+x.toFixed(2)
 line+=(i===0||g?'M':'L')+x.toFixed(2)+' '+a.toFixed(2)
 if(!mini&&(i===p.length-1||p.length<36))circles+='<circle data-tooltip="'+esc(d+' · '+fmt(y))+'" cx="'+x+'" cy="'+a+'" r="'+(i===p.length-1?3.5:2.3)+'" fill="'+c+'"/>'
 }
 let axis=(x,y,z,anc='start')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anc+'" fill="'+txt+'" font-size="11.5">'+z+'</text>'
 let stamp=d=>monthly?d.slice(0,7):d.slice(5).replace('-','/')
 let grid=mini?'':[t,(t+b)/2,b].map(y=>'<path d="M'+l+' '+y+'H'+r+'" stroke="'+txt+'" opacity=".18" />').join('')+axis(l,H-5,stamp(p[0][0]))+axis(r,H-5,stamp(p.at(-1)[0]),'end')+axis(l,12,'高 '+fmt(hi))+axis(r,12,'低 '+fmt(lo),'end')
 let marker=mark&&mark>=p[0][0]&&mark<=p.at(-1)[0]?'<line x1="'+X(mark)+'" x2="'+X(mark)+'" y1="'+t+'" y2="'+b+'" stroke="'+(dark?'#ffdf99':'var(--warm)')+'" stroke-dasharray="4 3"/>'+(X(mark)>55&&W-X(mark)>55?axis(X(mark),H-5,stamp(mark),'middle'):''):''
 marker+=marks.map(d=>'<line x1="'+X(d)+'" x2="'+X(d)+'" y1="'+t+'" y2="'+b+'" stroke="var(--warm)" stroke-dasharray="4 4" opacity=".85"/>').join('')
 let area=gap?'':'<path d="'+line+' L'+r+' '+b+' H'+l+'Z" fill="url(#'+gid+')"/>'
 return '<svg class="plt" aria-label="'+esc(label+'，从 '+p[0][0]+' 至 '+p.at(-1)[0]+'，最新 '+p.at(-1)[1])+'" role="img" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".22"/><stop offset="1" stop-color="'+c+'" stop-opacity=".01"/></linearGradient></defs>'+grid+area+marker+'<path fill="none" d="'+line+'" stroke-linejoin="round" stroke-linecap="round" stroke="'+c+'" stroke-width="'+(mini?1.6:2)+'"/>'+circles+'</svg>'
}
chart.seq=0
function diff(k,n=1){let p=tail(k,n+1);if(!num(p[1]))return '单期观测'
 let x=v(k)-p[1];const u=D[k].unit
 if(u==='%'||u==='个百分点')return sign(x)+' 个百分点'
 return sign(x,precision(k))+u}
function summary(k){let a=D[k],p=s(k)
 return '<button class="item" data-go="metric:'+k+'"><span class="tight"><b>'+esc(a.name)+'</b><small>'+dt(k)+(usable(k)||a.restricted?'':' · 待更新')+'</small></span><span class="minich">'+(p.length>2?chart(p.slice(-40),{mini:true,step:isStep(k),monthly:a.freq==='M',label:a.name}):'<span class="chip">'+(a.restricted?'查看来源':p.length===2?'两期抽样':'单期快照')+'</span>')+'</span><span class="right tight"><span class="rowval">'+show(k)+'</span><small>查看依据 ›</small></span></button>'}
const ready=(...ks)=>ks.every(k=>usable(k))
function mapview(){
 const k=metric,a=D[k],p=s(k),rec=p.slice(-120),d=dt(k),hits=evidence(k,rec)
 const showPoint=(pt)=>'<div class="between"><span>'+pt[0]+'</span><b>'+show(k,pt[1])+'</b></div>'
 const freq={M:'月度',D:'日度',W:'周度'}[a.freq]
 const changes=['政策路径 → 美元与人民币 → 国内融资条件 → 成长估值。若国内需求或盈利同步走强，外部压力可能被抵消。','通胀回升若伴随实际利率上行，科技估值更敏感。非农转弱可能改变政策路径，也可能拖累出口需求。','新订单与信贷若同步改善，再看企业现金流是否兑现。广义货币增加无法单独确认增量买盘。','同一指数跨期估值更有意义。高股息要核对分红覆盖，科技高估值要核对盈利预期。','沪市融资反映一部分杠杆交易，CFTC 是期货参与者分类持仓。两者都没有提供今天的外资净买入。','油价上涨需要区分供给与需求，黄金人民币价格还受汇率影响。高波动资产只提供背景，不能直接决定 A 股仓位。']
 return '<div class="between"><h2>市场图谱</h2><small>'+Object.keys(D).length+' 项指标 · 含来源链接与派生值</small></div><div class="filter">'+groups.map((x,i)=>button('group:'+i,x,'',group===i)).join('')+'</div><div class="box pile"><label>选择指标<select id="metric">'+keys[group].filter(k=>D[k]).map(id=>'<option value="'+id+'" '+(id===k?'selected':'')+'>'+esc(D[id].name)+'</option>').join('')+'</select></label><div class="between"><div class="tight"><small>'+d+'　·　'+freq+'</small><div class="n">'+show(k)+'</div></div><div class="tight right"><div>'+flag(a.restricted?'查看官方原文':usable(k)?'收录观测':'时效待复核',!a.restricted&&!usable(k))+'</div><small>'+(a.restricted?'':p.length>1?'较上一个收录值 '+diff(k):'仅一期观测')+'</small></div></div>'+ (a.restricted?'':chart(rec,{marks:hits.marks,step:isStep(k),monthly:a.freq==='M',label:a.name+'（'+a.unit+'）'}))+'<div class="between"><small>'+(a.restricted?'单位':'图中 '+rec.length+' 条')+' · '+a.unit+'</small>'+source(k)+'</div>'+hits.text+(a.error?'<div class="fact">本次获取异常，下面保留上次观测。</div>':'')+'<p>'+esc(a.note)+'</p><div class="callout">'+changes[group]+'</div><details><summary>最近原值与时点</summary>'+p.slice(-8).reverse().map(showPoint).join('')+'<small>月度统计如以每月 1 日记录，该日仅代表统计月份。发布可能滞后，缺失项不补齐。</small></details></div><div class="box"><h3>'+groups[group]+' · '+keys[group].length+' 项</h3>'+keys[group].filter(z=>z!==k&&D[z]).map(summary).join('')+'</div>'
}
function history(){
 let e=EV[eventIdx],p=e.data[eventK],i=p.findIndex(a=>a[0]===e.day),q=p[i][1]
 let stats=[0,5,20].map((h,j)=>{
 let pt=p[i+h],z=pt?(eventK==='DGS10'?sign((pt[1]-p[i-1][1])*100,0)+' 基点':sign(pt[1]-p[i-1][1])+' 点'):'未收齐'
 return '<div class="tight"><small>'+['首个交易日','再过 5 个交易日','再过 20 个交易日'][j]+'</small><h3>'+z+'</h3><small>'+(pt?pt[0]:'保留空值')+'</small></div>'}).join('')
 return '<div class="between"><h2>事件复盘</h2><small>按首个交易日定位 · 美国当地日期</small></div><div class="box pile"><label>政策事件<select id="evt">'+EV.map((z,j)=>'<option value="'+j+'" '+(eventIdx===j?'selected':'')+'>'+z.dt+' · '+z.label+'</option>').join('')+'</select></label><div class="between"><h3>'+e.desc+'</h3>'+link(e.url,'政策原文')+'</div><div class="between"><span>'+['DGS10','VIXCLS'].map((k,m)=>button('eventK:'+k,['美债 10 年','VIX'][m],'',k===eventK)).join('')+'</span><small>虚线对应 '+e.day+' · '+(eventK==='DGS10'?'单位为 %':'单位为点')+'</small></div>'+chart(p,{mark:e.day,label:e.label+D[eventK].name})+'<div class="between">'+stats+'</div><small>均以事件前一交易日 '+p[i-1][0]+' 的 '+fmt(p[i-1][1])+(eventK==='DGS10'?'%':' 点')+' 为基准。'+source(eventK)+'</small><div class="callout">'+e.logic+'</div><small>展示同期变化，不能将全部波动归因于单一政策。这些案例不代表策略回测收益。</small></div><div class="box pile"><h3>中国政策如何改变判断</h3><p>'+link('https://app.www.gov.cn/govdata/gov/202409/27/519960/article.html','2024 年 9 月 27 日 · 降准降息')+'　与美联储宽松相近，分析 A 股需要单列国内流动性变化。</p><p>'+link('https://www.ln.gov.cn/web/ywdt/rdgz/2025050910420125342/index.shtml','2025 年 5 月 8 日 · 逆回购降息')+'　先看融资成本能否传到企业，再看订单与现金流。银行还要检查净息差。</p>'+button('metric:CNORDER','查看制造业新订单 →','slim')+'</div>'
}
function illustration(){
 if(asset!==6)return ''
 return '<details class="fact"><summary>为什么标普上涨也可能亏钱？</summary><div class="pile"><p>假设未对冲汇率，忽略分红、税费与跟踪误差。下列数值只用于情景演练。</p><div class="half">'+[['标普变动 %','4'],['美元兑人民币变动 %','-2'],['买入溢价 %','5'],['卖出溢价 %','0']].map(([label,x],i)=>'<label>'+label+'<input type="number" step="any" value="'+x+'" data-sim="'+i+'"/></label>').join('')+'</div><div class="tight" aria-live="polite" id="sim">'+sim([4,-2,5,0])+'</div></div></details>'
}
function sim(a){
 if(a.some(x=>x===''||!num(Number(x))||Number(x)<=-100||Number(x)>10000))return '请补全情景参数，百分比需大于 −100 且不超过 10000。'
 let [m,f,b,e]=a.map(Number),nav=(1+m/100)*(1+f/100),gross=nav*(1+e/100)/(1+b/100)
 return '<small>人民币基础资产变动 '+sign(100*(nav-1))+'%</small><h3>场内持有结果约 '+sign(100*(gross-1))+'%</h3><small>标普与汇率收益相乘，再按卖出和买入时的溢价倍数之比调整。</small>'
}
