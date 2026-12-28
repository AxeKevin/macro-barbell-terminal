// Private snapshot loader. Never request a URL, evaluate imported HTML or persist a file.
function validateBook(book) {
 const problem=t=>{throw new Error(t)}
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
 if(!book||book.schema!=='jb-weeks-1'||!Array.isArray(book.snapshots)||!book.snapshots.length||book.snapshots.length>2000)problem('请选择持仓周档 JSON 文件。')
 const asOfDays=new Set()
 let previous=''
 const records=book.snapshots.map(x=>{
  if(!x||!validDate(x.received)||x.received<=previous||(x.asof!=null&&(!validDate(x.asof)||x.asof>x.received)))problem('日期缺失、重复或顺序错误。')
  if(x.asof&&asOfDays.has(x.asof))problem('周档中的交易日重复。')
  if(x.asof)asOfDays.add(x.asof)
  previous=x.received
  if(x.complete!==true||!Array.isArray(x.rows)||x.rows.length>2000||!x.names)problem('需要一份经过核对的完整持仓。')
  let total=0,pnl=0,symbols=new Set(),labels=Object.create(null)
  const rows=x.rows.map(row=>{
    if(!Array.isArray(row)||row.length!==7)problem('每笔持仓应有七个字段。')
    const [sym,q,price,cost,value,gain,rate]=row
    if(typeof sym!=='string'||!/^\d{6}$/.test(sym)||symbols.has(sym)||typeof x.names[sym]!=='string'||!x.names[sym].trim()||x.names[sym].length>60)problem('存在缺失、重复或不规范的证券代码与简称。')
    if(!Number.isSafeInteger(q)||q<=0||!num(price)||price<=0||!num(value)||value<0||!num(gain)||!(cost===null||num(cost))||!(rate===null||num(rate))||Math.abs(q*price-value)>.005001)problem('数量和现价未能与市值核对。')
    total+=value;pnl+=gain;symbols.add(sym);labels[sym]=x.names[sym]
    return [sym,q,price,cost,value,gain,rate]
  })
  if(!num(x.securities)||x.securities<0||!num(x.floating)||Math.abs(total-x.securities)>.005001||Math.abs(pnl-x.floating)>.005001)problem('市值或浮盈亏合计未通过对账。')
  if((x.invested!=null&&(!num(x.invested)||x.invested<0||x.invested>100))||(x.dayChange!=null&&!num(x.dayChange)))problem('券商仓位或当日盈亏格式有误。')
  return {received:x.received,asof:x.asof||null,securities:x.securities,floating:x.floating,invested:x.invested??null,dayChange:x.dayChange??null,names:labels,rows,complete:true}
 })
 return {schema:book.schema,snapshots:records}
}
function ledgerDelta(after,before){
 const rows=x=>new Map((x?.rows||[]).map(r=>[r[0],r]))
 const a=rows(after),b=rows(before)
 const weight=(r,total)=>!total?0:(r?.[4]||0)*100/total
 return Array.from(new Set([...a.keys(),...b.keys()])).map(code=>{
   const x=a.get(code),y=b.get(code),diff=before?(x?.[1]||0)-(y?.[1]||0):null
   const change=before?(x?.[4]||0)-(y?.[4]||0):null
   const current=weight(x,after.securities)
   const label=!before?'首期':!x?'本期未见':!y?'本期新增':diff>0?'数量增加':diff<0?'数量减少':'数量不变'
   return {code,r:x,prev:y,name:after.names[code]||before?.names[code],diff,change,label,current,weightDelta:before&&before.securities&&after.securities?current-weight(y,before.securities):null}
 }).sort((x,y)=>y.current-x.current)
}
const weeklyLedger=(()=>{
 const embedded=typeof WEEKLY_INPUT!=='undefined'&&WEEKLY_INPUT!==null
 let book=embedded?validateBook(WEEKLY_INPUT):null
 let ix=book?book.snapshots.length-1:0,notice='',hidden=true,request=0
 const masked=()=>embedded?mask:hidden
 const maskVal=(n,d=2,signed=false)=>n==null?'—':masked()?'••••':signed?sign(n,d):fmt(n,d)
 const pctVal=x=>num(x)?fmt(x)+'%':'未显示'
 const command=(key,title,on=false)=>'<button type="button" class="slim'+(on?' sel':'')+'" data-ledger="'+key+'">'+title+'</button>'
 const picker=()=>'<label class="book-select"><span>选择持仓周档</span><input type="file" accept=".json,application/json" data-ledger="file" aria-label="在本机打开持仓周档 JSON"></label>'
 const headItem=(t,v,h)=>'<div class="book-num"><small>'+t+'</small><strong>'+v+'</strong><small>'+h+'</small></div>'
 const displayDate=x=>x.asof||x.received
 const basis=x=>x.asof?'交易日':'收件日'
 function empty(){
  return '<section class="box pile book-empty"><h2>在本机查看持仓复盘</h2><p>选择你收到的持仓周档 JSON，即可查看每期持仓和相邻两期的变化。公开页面不预装任何人的账户数据。</p>'+picker()+'<small>文件只在当前页面内读取。刷新或关闭后清除，换设备需要重新选择文件。请勿把个人文件发到公开仓库。</small><div class="half"><div class="fact tight"><b>首期先对账</b><p>证券市值、浮盈亏和券商仓位分开看。仅有一张截图时不计算周收益。</p></div><div class="fact tight"><b>第二期起看变化</b><p>逐笔比较数量、市值和占比。持仓变化可能来自申赎、分红或拆分，不能直接推断买卖。</p></div></div></section>'
 }
 function line(z){
   const r=z.r
   const top='<span><b>'+esc(z.name)+'</b><small>'+z.code+'</small></span>'
   const wt='<span><b>'+pctVal(z.current)+'</b><small>'+(num(z.weightDelta)?sign(z.weightDelta)+' 个百分点':'证券内部')+'</small></span>'
   const mv='<span><b>'+maskVal(r?.[4])+'</b><small>'+(num(z.change)?'变化 '+maskVal(z.change,2,true):'元')+'</small></span>'
   const q='<span><b>'+z.label+'</b><small>'+(z.diff===null||z.diff===0||masked()?'查看明细':maskVal(z.diff,0,true)+' 股 / 份')+'</small></span>'
   const metric=(t,v)=>'<div><small>'+t+'</small><b>'+v+'</b></div>'
   const cur=r?metric('持有股数 / 份额',maskVal(r[1],0))+metric('现价 / 成本',maskVal(r[2],3)+' / '+maskVal(r[3],3))+metric('浮盈亏（元）',maskVal(r[5],2,true))+metric('浮盈亏率',num(r[6])?sign(r[6])+'%':'—'):''
   const delta=z.prev&&r?metric('浮盈亏变化（元）',maskVal(r[5]-z.prev[5],2,true)):''
   const old=z.prev?metric('上期股数 / 份额',maskVal(z.prev[1],0))+metric('上期市值（元）',maskVal(z.prev[4])):''
   return '<details class="book-line" data-book-code="'+z.code+'"><summary><div class="book-row">'+top+wt+mv+q+'<span class="book-arrow" aria-hidden="true">›</span></div></summary><div class="book-more">'+cur+old+delta+'</div></details>'
 }
 function timeline(s){
   if(s.length<2)return ''
   return '<details class="box"><summary>查看历次仓位 · '+s.length+' 期</summary><div class="pile book-history">'+s.map((x,i)=>'<button type="button" data-ledger="at-'+i+'" class="book-tick'+(ix===i?' sel':'')+'"><span>'+displayDate(x)+'</span><span class="pct"><span style="display:block;width:'+(x.invested||0)+'%"></span></span><b>'+pctVal(x.invested)+'</b></button>').reverse().join('')+'</div><small>按收件顺序展示。条形长度代表券商显示的账户仓位。</small></details>'
 }
 function view(){
  const msg='<div role="status" class="'+(notice?'fact':'book-none')+'">'+esc(notice)+'</div>'
  if(!book)return msg+empty()
  const s=book.snapshots,x=s[ix],p=s[ix-1],rows=ledgerDelta(x,p)
  const chips='<div class="between"><h2>持仓复盘</h2><div class="flex">'+command('mask',masked()?'显示金额与数量':'隐藏金额与数量')+(embedded?'':command('clear','清除本次数据'))+'</div></div>'
  const select=s.length===1?'<b>'+basis(x)+' '+displayDate(x)+'</b>':'<label>选择本期<select data-ledger="period">'+s.map((r,j)=>'<option value="'+j+'" '+(j===ix?'selected':'')+'>'+displayDate(r)+' · '+basis(r)+'</option>').reverse().join('')+'</select></label>'
  const dates='<div class="between">'+select+'<small>'+(p?'对比上期 '+displayDate(p)+'（'+basis(p)+'）':'首期基线 · 等待下一张完整截图')+'</small></div>'
  const pnlNote=p?'浮盈亏变化 '+maskVal(x.floating-p.floating,2,true):'当日盈亏 '+maskVal(x.dayChange,2,true)
  const accountDiff=p&&num(p.invested)&&num(x.invested)?'变化 '+sign(x.invested-p.invested)+' 个百分点':'券商显示口径'
  const snap='<div class="book-numbers">'+headItem('证券市值（元）',maskVal(x.securities),p?'变化 '+maskVal(x.securities-p.securities,2,true):x.rows.length+' 笔已对账')+headItem('浮动盈亏（元）',maskVal(x.floating,2,true),pnlNote)+headItem('账户仓位',pctVal(x.invested),accountDiff)+'</div>'
  const introductory=!p?'尚无上期可比。下一次记录将展示数量、市值、占比和浮盈亏的变化。':'两期之间有 '+rows.filter(z=>z.diff!==0).length+' 个品种的持有数量变化。'+(rows.some(z=>z.diff!==0)?'请结合交易、分红与份额调整核对原因。':'市值变化仍需结合分红等因素解释。')
  const split=rows.length>1?'前两项合计占证券市值 '+pctVal(rows[0].current+rows[1].current)+'。':''
  return msg+chips+'<section class="box pile">'+dates+snap+'<div class="callout">'+split+introductory+'</div><small>'+(x.asof?'交易日由截图或本人确认。':'截图没有标明交易日，按收到日期归档。')+'市值差包含买卖与资金变动，浮盈亏也不含完整已实现收益。缺少交易流水时不估算区间收益或最大回撤。</small></section>'+timeline(s)+'<section class="box pile"><div class="between"><h2>逐笔持仓</h2><small>点击品种展开明细</small></div><div><div class="book-row book-caption"><span>品种</span><span>证券占比</span><span>市值（元）</span><span>数量变化</span><span></span></div>'+(rows.length?rows.map(line).join(''):'本期没有证券持仓。')+'</div><small>比重以当期证券市值为分母。显示成本可能有舍入，浮盈亏采用对账后的券商原值。金额开关仅遮挡展示，无法给文件加密。</small></section>'+(embedded?'':'<div class="box pile">'+picker()+'<small>仅在本页临时加载。换一份周档将替代当前展示，原文件不受影响。</small></div>')
 }
 const redraw=()=>{
   const open=ROOT.querySelectorAll?Array.from(ROOT.querySelectorAll('.book-line[open]'),el=>el.dataset.bookCode):[]
   render({kind:'local'})
   open.forEach(code=>{const d=ROOT.querySelector('[data-book-code="'+code+'"]');if(d)d.open=true})
 }
 ROOT.addEventListener('click',e=>{
   const b=e.target.closest('button[data-ledger]');if(!b)return
   const v=b.dataset.ledger
   if(v==='mask'){if(embedded)mask=!mask;else hidden=!hidden}
   else if(v==='clear'&&!embedded){book=null;hidden=true;notice='';request++}
   else if(/^at-\d+$/.test(v)&&book?.snapshots[+v.slice(3)])ix=+v.slice(3)
   else return
   redraw()
 })
 ROOT.addEventListener('change',async e=>{
   const t=e.target
   if(t.dataset.ledger==='period'&&book?.snapshots[+t.value]){ix=+t.value;redraw();return}
   if(t.dataset.ledger!=='file'||embedded||!t.files?.length)return
   const file=t.files[0],token=++request
   try{
      if(file.size>5000000)throw new Error('文件超过 5 MB。')
      const data=await file.text()
      if(token!==request)return
      const incoming=validateBook(JSON.parse(data.replace(/^\uFEFF/,'')))
      book=incoming;ix=book.snapshots.length-1;hidden=true;notice=''
   }catch(err){if(token!==request)return;t.value='';notice='未导入。'+(err instanceof SyntaxError?'请选择有效的持仓周档 JSON。':err.message)}
   if(page===4)redraw()
 })
 return view
})()
function ledgerView(){return weeklyLedger()}
