const ROOT=document.getElementById('jbdesk'), $=q=>ROOT.querySelector(q), E=createEngine(D,DAY), {v,date,s,age,tail,num,usable,check,plan}=E
const groups=['利率与汇率','通胀与就业','中国经济','指数估值','资金与持仓','跨资产']
const keys=[['DFEDTARU','DGS10','DGS2','T10Y2Y','DFII10','CN10Y','CN30Y','CNLPR1','CNLPR5','DEXCHUS','DEXJPUS','DTWEXBGS','IORB','SOFR'],['PCEPILFE','CPIAUCNS','PPIFID','PAYEMS','UNRATE','SAHMREALTIME','ICSA'],['CNPMI','CNORDER','CNM1','CNM2','CNTSF','CNCPI','CNPPI','CNUNRATE'],Object.keys(D).filter(k=>/^(H30269|000300|000688|931743|980092)_/.test(k)),['SSE_BAL','SSE_BUY','SSE_REPAY','WALCL','COT_ES','COT_GOLD','COT_OIL','COT_SOY','COT_CU','COT_BTC'],['SP500','VIXCLS','BAMLH0A0HYM2','GOLD','CBBTCUSD','DCOILWTICO','PSOYBUSDM','PCOPPUSDM']]
let page=0,asset=1,mode=0,group=0,metric='DFII10',eventIdx=0,eventK=EV[0]?.data?.DGS10?'DGS10':'SP500'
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
const mkStamp=(day,monthly)=>monthly&&day.endsWith('-01')?day.slice(0,7):day
const mkRaw=(y,unit)=>String(y).replace(/^(\-?\d+)/,n=>n.replace(/\B(?=(\d{3})+(?!\d))/g,','))+(unit==='指数'?'':unit)
const mkGap=(d0,d1,freq)=>{
 if(freq==='M')return (Number(d1.slice(0,4))-Number(d0.slice(0,4)))*12+Number(d1.slice(5,7))-Number(d0.slice(5,7))>1
 return Date.parse(d1)-Date.parse(d0)>864e5*(freq==='W'?10:7)
}
const chart=(p,opt={})=>{
 p=p.filter(([day,y])=>num(y)&&Number.isFinite(Date.parse(day)))
 if(!p.length)return '<div class="fact sml">暂无可绘制的观测值。</div>'
 const {mini=false,dark=false,mark='',marks=[],monthly=false,step=false,label='趋势',key=''}=opt
 const z=D[key]||{},unit=z.unit||'',freq=z.freq||(monthly?'M':'D'),months=freq==='M'
 const t0=Date.parse(p[0][0]),span=Date.parse(p.at(-1)[0])-t0
 const ys=p.map(x=>x[1]),lo=Math.min(...ys),hi=Math.max(...ys)
 const pos=d=>span?(Date.parse(d)-t0)/span:.5,yPos=y=>lo===hi ? .5 :(hi-y)/(hi-lo)
 const hints=[...new Set([mark,...marks].filter(d=>d>=p[0][0]&&d<=p.at(-1)[0]))]
 const initial=p.findIndex(([d])=>d===mark),i=initial<0?p.length-1:initial
 const stamp=d=>mkStamp(d,months),value=mkRaw(p[i][1],unit),dateText=stamp(p[i][0])
 const data=esc(JSON.stringify({p,lo,hi,t0,span,months,unit,mini,i,hints,key}))
 const pop='<span class="mk-pop" aria-hidden="true" hidden><span></span><b></b><span></span></span>'
 const miniWrap=body=>'<span class="mk-spot mk-mini" data-plot="'+data+'">'+body+pop+'</span>'
 if(p.length===1){
   if(mini)return miniWrap('<span class="chip mk-dot">单期快照</span>')
   return '<div class="mk-spot mk-single fact" data-plot="'+data+'" tabindex="0" role="img" aria-label="'+esc(label+'，单期观测，'+dateText+'，'+value)+'"><span class="mk-dot">'+dateText+'　<b>'+esc(value)+'</b></span><small>仅收录一期观测，暂不绘制趋势线。</small>'+pop+'</div>'
 }
 const W=mini?126:1000,H=mini?34:180,margin=mini?3:0
 const gid='jbfill'+(++chart.seq),c=dark?'#9ae5bb':'var(--accent)'
 const commands=[],dots=[]
 let gap=false
 p.forEach(([d,y],i)=>{
   const x=(margin+(W-2*margin)*pos(d)).toFixed(2),a=(margin+(H-2*margin)*yPos(y)).toFixed(2)
   const g=i>0&&mkGap(p[i-1][0],d,freq)
   if(g)gap=true
   if(step&&i&&!g)commands.push('H'+x)
   commands.push((!i||g?'M':'L')+x+' '+a)
   if(g||p.length===2||(!mini&&(p.length<24||i+1<p.length&&mkGap(d,p[i+1][0],freq)))||(!i&&p.length>1&&mkGap(d,p[1][0],freq)))dots.push('M'+x+' '+a+'h.01')
 })
 const line=commands.join(''),area=gap?'':'<path d="'+line+' L'+(W-margin)+' '+H+' H'+margin+'Z" fill="url(#'+gid+')"/>'
 const path=(d,width)=>'<path fill="none" d="'+d+'" stroke-linejoin="round" stroke-linecap="round" stroke="'+c+'" stroke-width="'+width+'" vector-effect="non-scaling-stroke"/>'
 const svg='<svg class="plt" aria-hidden="true" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".18"/><stop offset="1" stop-color="'+c+'" stop-opacity=".015"/></linearGradient></defs>'+area+path(line,mini?1.5:2)+(dots.length?path(dots.join(''),mini?2:4):'')+'</svg>'
 const cross='<span class="mk-cross" style="left:'+(100*pos(p[i][0]))+'%"><i style="top:'+(100*yPos(p[i][1]))+'%"></i></span>'
 if(mini)return miniWrap(svg+cross)
 const flags=hints.map(d=>'<span class="mk-dash" style="left:'+(100*pos(d))+'%"></span>').join('')
 const axis=y=>fmt(y,key?precision(key):2)
 const labels=lo===hi?'<span>'+axis(hi)+'</span>':'<span>'+axis(hi)+'</span><span>'+axis(lo)+'</span>'
 return '<div class="mk-plot'+(dark?' mk-dark':'')+'"><div class="mk-read"><span class="mk-stamp">'+dateText+'</span><b class="mk-val">'+esc(value)+'</b>'+(dark?'<span class="mk-help">悬停或轻触读数</span>':'')+'</div>'+
 '<div class="mk-grid"><div class="mk-axis'+(lo===hi?' mk-flat':'')+'">'+labels+'</div>'+
 '<div role="slider" tabindex="0" class="mk-spot mk-slider" data-plot="'+data+'" aria-label="'+esc(label+'，左右键逐项查看')+'" aria-orientation="horizontal" aria-valuemin="1" aria-valuemax="'+p.length+'" aria-valuenow="'+(i+1)+'" aria-valuetext="'+esc(dateText+'　'+value)+'">'+
 svg+flags+cross+pop+'</div>'+
 '<div class="mk-dates"><span>'+stamp(p[0][0])+'</span><span>'+stamp(p.at(-1)[0])+'</span></div></div>'+
 (dark?'':'<small class="mk-tip">悬停、轻触或按 ← → 查看最近观测点，按 Esc 复位。'+(gap?'断线表示观测有间隔，不补值。':'')+'</small>')+'</div>'
}
chart.seq=0
// Keep the cursor on observations, even across weekends and missing periods.
const mkData=new WeakMap()
let mkActive=null,mkTouch=null
function mkSeries(el){
 let obj=mkData.get(el)
 if(!obj||obj.rev!==el.dataset.plot){
   obj=JSON.parse(el.dataset.plot)
   obj.rev=el.dataset.plot
   obj.times=obj.p.map(([d])=>Date.parse(d))
   obj.at=obj.i
   mkData.set(el,obj)
 }
 return obj
}
function mkNearest(times,when){
 let l=0,r=times.length-1
 while(l<r){const mid=(l+r)>>1;if(times[mid]<when)l=mid+1;else r=mid}
 return l&&when-times[l-1]<times[l]-when?l-1:l
}
function mkPlace(el,pop,x,y,compact){
 const box=el.getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight
 const inset=8,offset=14
 const ceiling=Math.max(0,$('.jbhead')?.getBoundingClientRect().bottom||0)+inset-box.top
 const floor=window.innerHeight-inset-box.top-h
 const px=x*box.width,py=y*box.height
 let left,top
 if(!compact&&Math.max(px,box.width-px)>=w+offset){
   left=px<box.width/2?px+offset:px-offset-w
   top=Math.max(0,Math.min(box.height-h,py-h/2))
 }else{
   left=px-w/2
   top=py-offset-h>=ceiling?py-offset-h:py+offset
 }
 pop.style.left=Math.round(Math.max(inset-box.left,Math.min(left,window.innerWidth-inset-w-box.left)))+'px'
 pop.style.top=Math.round(Math.max(ceiling,Math.min(top,floor)))+'px'
}
function mkPaint(el,obj,i,open){
 const {p,lo,hi,t0,span,months,unit,mini,hints,key,times}=obj
 const [day,y]=p[i],stamp=mkStamp(day,months),value=mkRaw(y,unit)
 const pop=el.querySelector('.mk-pop'),cross=el.querySelector('.mk-cross')
 const px=span?(times[i]-t0)/span:.5,py=hi===lo ? .5 :(hi-y)/(hi-lo)
 // The sparkline SVG includes a three-unit inset on each side.
 const x=mini?(3+120*px)/126:px,top=mini?(3+28*py)/34:py
 if(cross){
   cross.style.left=(100*x)+'%'
   cross.firstElementChild.style.top=(100*top)+'%'
   if(!mini){
     const plot=el.closest('.mk-plot')
     plot.querySelector('.mk-stamp').textContent=stamp
     plot.querySelector('.mk-val').textContent=value
     el.setAttribute('aria-valuenow',String(i+1))
     el.setAttribute('aria-valuetext',stamp+'　'+value)
   }
 }
 obj.at=i
 pop.hidden=!open
 el.classList.toggle('mk-inspect',open)
 if(!open)return
 // Keep the original observation in the chart header and mark rounded values.
 const decimals=n=>String(n).split('.')[1]?.length||0
 const digits=Math.max(precision(key),Math.min(4,decimals(y)))
 let comparison=p.length===1?'单期观测':'区间首期'
 if(i){
   const prev=p[i-1][1],delta=y-prev,places=Math.max(digits,Math.min(4,decimals(prev)))
   const change=delta!==0&&Math.abs(delta)<.5*10**-places
     ?(delta<0?'微降':'微升'):sign(delta,places)+(unit==='%'?' 个百分点':unit)
   comparison='较前值 '+change
 }
 pop.children[0].textContent=stamp+(hints.includes(day)?' · 标注日':'')
 pop.children[1].textContent=(decimals(y)>digits?'≈ ':'')+fmt(y,digits)+unit
 pop.children[2].textContent=comparison
 mkPlace(el,pop,x,top,mini||!cross)
}
function mkDismiss(){
 const el=mkActive
 mkActive=null
 if(!el?.isConnected||!el.dataset.plot)return
 const obj=mkSeries(el)
 mkPaint(el,obj,obj.i,false)
}
function mkSelect(el,x,command){
 const obj=mkSeries(el)
 const {at,p,t0,span,mini,times}=obj,last=p.length-1
 let i
 if(command){
   const keys={ArrowRight:at+1,ArrowUp:at+1,ArrowLeft:at-1,ArrowDown:at-1,Home:0,End:last,PageUp:at+10,PageDown:at-10,focus:at}
   if(!Object.prototype.hasOwnProperty.call(keys,command))return false
   i=Math.max(0,Math.min(last,keys[command]))
 }else{
   const box=el.getBoundingClientRect()
   if(!box.width)return false
   const ratio=(x-box.left)/box.width
   const when=t0+(mini?(126*ratio-3)/120:ratio)*span
   i=mkNearest(times,when)
 }
 if(mkActive===el&&i===at&&!el.querySelector('.mk-pop').hidden)return true
 if(mkActive!==el)mkDismiss()
 mkActive=el
 mkPaint(el,obj,i,true)
 return true
}
ROOT.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.mk-spot')
 if(!e.isPrimary||e.button!==0)return
 mkTouch=e.pointerType==='touch'?el:null
 if(!el){mkDismiss();return}
 if(!el.matches('.mk-mini'))el.focus({preventScroll:true})
 if(el.setPointerCapture&&el.hasPointerCapture?.(e.pointerId)===false)el.setPointerCapture(e.pointerId)
 mkSelect(el,e.clientX)
})
// Touch the small graph to read it. The rest of its row still opens details.
ROOT.addEventListener('click',e=>{
 if(mkTouch&&e.target.closest('.mk-mini')===mkTouch){
   e.preventDefault()
   e.stopPropagation()
 }
 mkTouch=null
},true)
function mkMove(e){
 const el=e.target.closest('.mk-spot')
 if(el&&e.isPrimary&&(e.pointerType!=='touch'||e.buttons))mkSelect(el,e.clientX)
}
ROOT.addEventListener('pointerover',mkMove)
ROOT.addEventListener('pointermove',mkMove)
ROOT.addEventListener('pointerout',e=>{
 if(mkActive&&e.pointerType!=='touch'&&mkActive.contains(e.target)&&!mkActive.contains(e.relatedTarget))mkDismiss()
})
ROOT.addEventListener('pointercancel',()=>{mkTouch=null;mkDismiss()})
document.defaultView?.addEventListener('resize',mkDismiss)
document.defaultView?.addEventListener('blur',mkDismiss)
document.addEventListener?.('pointerdown',e=>{if(mkActive&&!ROOT.contains(e.target))mkDismiss()})
ROOT.addEventListener('focusin',e=>{
 if(e.target.matches('.mk-spot:focus-visible'))mkSelect(e.target,0,'focus')
})
ROOT.addEventListener('focusout',e=>{
 if(mkActive&&(e.target===mkActive||e.target.contains(mkActive)))mkDismiss()
})
ROOT.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='Escape'&&mkActive){mkDismiss();e.preventDefault();return}
 const el=e.target.matches('.mk-slider')?e.target:e.target.closest('.item')?.querySelector('.mk-mini')
 if(el&&el.clientWidth&&mkSelect(el,0,e.key)){e.preventDefault();e.stopPropagation()}
})
function diff(k,n=1){let p=tail(k,n+1);if(!num(p[1]))return '单期观测'
 let x=v(k)-p[1];const u=D[k].unit
 if(u==='%'||u==='个百分点')return sign(x)+' 个百分点'
 return sign(x,precision(k))+u}
function summary(k){let a=D[k],p=s(k)
 return '<button class="item" data-go="metric:'+k+'"><span class="tight"><b>'+esc(a.name)+'</b><small>'+dt(k)+(usable(k)||a.restricted?'':' · 待更新')+'</small></span><span class="minich">'+(p.length?chart(p.slice(-40),{mini:true,key:k,step:isStep(k),monthly:a.freq==='M',label:a.name}):'<span class="chip">'+(a.restricted?'查看来源':'暂无观测')+'</span>')+'</span><span class="right tight"><span class="rowval">'+show(k)+'</span><small>查看依据 ›</small></span></button>'}
const ready=(...ks)=>ks.every(k=>usable(k))
let mkQuery=''
const mkNormalize=v=>v.toLowerCase().replace(/[\s·_－-]/g,'')
const mkAliases={VIXCLS:'恐慌指数',DGS10:'美债十年10y',DGS2:'美债两年2y',DFII10:'美债实际利率tips',CN10Y:'中债十年',CN30Y:'中债三十年',PAYEMS:'非农就业nfp',CNTSF:'社会融资',CNORDER:'pmi订单',DEXCHUS:'人民币汇率usdcny',CBBTCUSD:'btc',SP500:'标普s&p',BAMLH0A0HYM2:'美债信用利差高收益债',DFEDTARU:'美联储利率',GOLD:'金价au',ICSA:'初请失业金'}
const mkFind=q=>{
 const fields=q.trim().split(/\s+/).map(mkNormalize).filter(Boolean)
 if(!fields.length)return []
 return keys.flat().filter(k=>D[k]&&fields.every(term=>mkNormalize([k,D[k].name,D[k].source,mkAliases[k]||''].join(' ')).includes(term)))
}
function mkSearch(){
 return '<div class="mk-find"><input type="search" id="jb-market-find" aria-label="搜索全部市场指标" autocomplete="off" maxlength="100" placeholder="搜索指标，如非农、VIX、红利" value="'+esc(mkQuery)+'" aria-controls="mk-results" aria-expanded="false"><div id="mk-results" hidden></div></div>'
}
function mkResults(input,open){
 const panel=input.parentElement.querySelector('#mk-results')
 mkQuery=input.value.trim().slice(0,100)
 const visible=open&&!!mkQuery
 input.setAttribute('aria-expanded',String(visible))
 panel.hidden=!visible
 if(!visible)return
 const matches=mkFind(mkQuery)
 panel.innerHTML='<small role="status">'+(matches.length?'找到 '+matches.length+' 项':'没有匹配项，请尝试名称或代码')+'</small>'+matches.map(k=>button('metric:'+k,'<span>'+esc(D[k].name)+'</span><small>'+k+'</small>','mk-result')).join('')
}
ROOT.addEventListener('input',e=>{if(e.target.id==='jb-market-find')mkResults(e.target,true)})
ROOT.addEventListener('focusin',e=>{if(e.target.id==='jb-market-find')mkResults(e.target,true)})
ROOT.addEventListener('focusout',e=>{
 const wrap=e.target.closest('.mk-find')
 if(wrap&&!wrap.contains(e.relatedTarget)){
   // A touch click can move focus to the body before the click event.
   setTimeout(()=>{if(wrap.isConnected&&!wrap.contains(document.activeElement))mkResults(wrap.querySelector('input'),false)},150)
 }
})
ROOT.addEventListener('click',e=>{
 const field=$('#jb-market-find')
 if(!field)return
 if(e.target===field)mkResults(field,true)
 else if(!e.target.closest('.mk-find')||e.target.closest('.mk-result'))mkResults(field,false)
})
ROOT.addEventListener('keydown',e=>{
 const wrap=e.target.closest('.mk-find')
 if(!wrap||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
 const input=wrap.querySelector('input')
 if(e.key==='Escape'){e.preventDefault();input.focus({preventScroll:true});mkResults(input,false);return}
 if(!['ArrowUp','ArrowDown','Enter'].includes(e.key))return
 if(e.key==='Enter'&&e.target!==input)return
 if(input.getAttribute('aria-expanded')==='false')mkResults(input,true)
 const list=Array.from(wrap.querySelectorAll('.mk-result'))
 if(!list.length)return
 e.preventDefault()
 if(e.key==='Enter'){list[0].click();return}
 const at=list.indexOf(e.target),next=e.key==='ArrowDown'?at+1:at<0?list.length-1:at-1
 const target=list[next]||input
 target.focus({preventScroll:true})
 if(target!==input){
   const bounds=target.getBoundingClientRect(),panel=target.parentElement,rect=panel.getBoundingClientRect()
   if(bounds.bottom>rect.bottom)panel.scrollTop+=bounds.bottom-rect.bottom
   else if(bounds.top<rect.top)panel.scrollTop+=bounds.top-rect.top
 }
})
function mkWindow(k,limit=120){
 const a=D[k],all=s(k).slice(-120),rec=all.slice(-limit)
 const ranges=[...new Set([...(a.freq==='M'?[12,36,60]:a.freq==='W'?[13,26,52]:[20,60]).filter(n=>n<all.length),all.length])]
 const controls=ranges.length<2?'':'<div class="mk-interval" role="group" aria-label="选择观测条数">'+ranges.map(n=>'<button type="button" data-mkwin="'+n+'" aria-pressed="'+(n===rec.length)+'" class="'+(n===rec.length?'sel':'')+'">近 '+n+' 期</button>').join('')+'</div>'
 const hits=rec.length>1?evidence(k,rec):{marks:[],text:''}
 const info='<div class="between"><small>'+rec.length+' 期 · 单位 '+esc(a.unit)+'</small>'+controls+'</div>'
 return info+chart(rec,{key:k,marks:hits.marks,step:isStep(k),monthly:a.freq==='M',label:a.name+'（'+a.unit+'）'})+hits.text
}
ROOT.addEventListener('click',e=>{
 const b=e.target.closest('button[data-mkwin]')
 if(!b||b.getAttribute('aria-pressed')==='true')return
 const panel=b.closest('.mk-window'),n=Number(b.dataset.mkwin)
 if(!panel||!n)return
 panel.innerHTML=mkWindow(panel.dataset.metric,n)
 panel.querySelector('[data-mkwin="'+n+'"]')?.focus({preventScroll:true})
})
function mapview(){
 const k=metric,a=D[k],p=s(k),d=dt(k)
 const dateLabel=day=>mkStamp(day,a.freq==='M'&&day.endsWith('-01'))
 const showPoint=([day,y])=>'<div class="between"><span>'+dateLabel(day)+'</span><b>'+esc(mkRaw(y,a.unit))+'</b></div>'
 const freq={M:'月度',D:'日度',W:'周度'}[a.freq]
 const changes=['政策路径 → 美元与人民币 → 国内融资条件 → 成长估值。若国内需求或盈利同步走强，外部压力可能被抵消。','通胀回升若伴随实际利率上行，科技估值更敏感。非农转弱可能改变政策路径，也可能拖累出口需求。','新订单与信贷若同步改善，再看企业现金流是否兑现。广义货币增加无法单独确认增量买盘。','同一指数跨期估值更有意义。高股息要核对分红覆盖，科技高估值要核对盈利预期。','沪市融资反映一部分杠杆交易，CFTC 是期货参与者分类持仓。两者都没有提供今天的外资净买入。','油价上涨需要区分供给与需求，黄金人民币价格还受汇率影响。高波动资产只提供背景，不能直接决定 A 股仓位。']
 const available=keys[group].filter(z=>D[z]),others=available.filter(z=>z!==k)
 const title='<div class="between mk-head"><div><h2>市场图谱</h2><small>'+Object.keys(D).length+' 项指标 · 原值与派生值</small></div>'+mkSearch()+'</div>'
 const nav='<div class="filter mk-filter">'+groups.map((x,i)=>button('group:'+i,x,'',group===i)).join('')+'</div>'
 const select='<label>选择指标<select id="metric">'+available.map(id=>'<option value="'+id+'" '+(id===k?'selected':'')+'>'+esc(D[id].name)+'</option>').join('')+'</select></label>'
 const diffText=p.length>1?'较 '+dateLabel(p.at(-2)[0])+'　'+diff(k):p.length?'单期观测':'暂无观测'
 const value=a.restricted?'<div class="fact tight"><h3>仅提供官方链接</h3><span>'+freq+' · 单位 '+esc(a.unit)+'</span></div>':
 '<div class="between"><div class="tight"><small>'+d+'　·　'+freq+'</small><div class="n">'+show(k)+'</div></div><div class="tight right"><div>'+flag(a.error?'本次获取异常':usable(k)?'收录观测':'时效待复核',!usable(k))+'</div><small>'+diffText+'</small></div></div>'+
 (a.error?'<div class="fact">本次未能更新，保留此前观测和日期。</div>':'')+'<div class="mk-window pile" data-metric="'+k+'">'+mkWindow(k)+'</div>'
 const lesson=typeof learnHome==='function'?button('learn:'+k,'读懂这个指标 →','slim'):''
 const refs='<div class="between"><div class="flex"><small>'+k+'</small>'+lesson+'</div><span>'+source(k)+'</span></div>'
 const note='<p>'+esc(a.note)+'</p><div class="callout">'+changes[group]+'</div>'
 const values=!p.length?'':'<details class="mk-values"><summary>最近 '+Math.min(8,p.length)+' 期原值与时点</summary>'+p.slice(-8).reverse().map(showPoint).join('')+'<small>各期按观测日期标注。月初日期代表统计月份，正式发布可能滞后。</small></details>'
 return title+nav+'<div class="box pile mk-detail">'+select+value+refs+note+values+'</div><div class="box"><h3>'+groups[group]+' · 其他 '+others.length+' 项</h3>'+others.map(summary).join('')+'</div>'
}
function history(){
 const e=EV[eventIdx],k=e.data[eventK]?eventK:Object.keys(e.data)[0],p=e.data[k],i=p.findIndex(a=>a[0]===e.day)
 const label={DGS10:'美债 10 年',SP500:'标普 500',VIXCLS:'VIX'}
 const options=Object.keys(e.data).map(key=>button('eventK:'+key,label[key]||esc(D[key].name),'',k===key)).join('')
 const select='<label>政策事件<select id="evt">'+EV.map((z,j)=>'<option value="'+j+'" '+(eventIdx===j?'selected':'')+'>'+z.dt+' · '+esc(z.label)+'</option>').join('')+'</select></label>'
 const baseline=i>0?p[i-1]:null
 const compare=y=>k==='DGS10'?sign((y-baseline[1])*100,0)+' 基点':k==='SP500'?sign((y/baseline[1]-1)*100)+'%':sign(y-baseline[1])+' 点'
 const stats=[0,5,20].map((h,j)=>{
   const pt=i<0?null:p[i+h],z=pt&&baseline?compare(pt[1]):'未收齐'
   return '<div class="tight"><small>'+['首个交易日','再过 5 个交易日','再过 20 个交易日'][j]+'</small><h3>'+z+'</h3><small>'+(pt?pt[0]:'保留空值')+'</small></div>'
 }).join('')
 const base=baseline?'均以事件前一交易日 '+baseline[0]+' 的 '+show(k,baseline[1])+' 为基准。':'缺少事件前一交易日的观测。'
 return '<div class="between"><h2>事件复盘</h2><small>按首个交易日定位 · 美国当地日期</small></div><div class="box pile mk-event">'+select+
 '<div class="between"><h3>'+esc(e.desc)+'</h3>'+link(e.url,'政策原文')+'</div><div class="between"><span>'+options+'</span><small>虚线对应 '+e.day+' · 单位 '+esc(D[k].unit)+'</small></div>'+
 chart(p,{key:k,mark:e.day,label:e.label+D[k].name})+
 '<div class="mk-stats">'+stats+'</div><small>'+base+source(k)+'</small><div class="callout">'+esc(e.logic)+'</div><small>展示同期变化，不能将全部波动归因于单一政策。这些案例不代表策略回测收益。</small></div>'+
 '<div class="box pile"><h3>中国政策如何改变判断</h3><p>'+link('https://app.www.gov.cn/govdata/gov/202409/27/519960/article.html','2024 年 9 月 27 日 · 降准降息')+'　与美联储宽松相近，分析 A 股需要单列国内流动性变化。</p><p>'+link('https://www.ln.gov.cn/web/ywdt/rdgz/2025050910420125342/index.shtml','2025 年 5 月 8 日 · 逆回购降息')+'　先看融资成本能否传到企业，再看订单与现金流。银行还要检查净息差。</p>'+button('metric:CNORDER','查看制造业新订单 →','slim')+'</div>'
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
