// These labels explain observed data. They never set a position limit.
function evidence(k,rec){
 const within=d=>rec.length&&d>=rec[0][0]&&d<=rec.at(-1)[0]
 let marks=[],text='',items=[],description='',more=''
 const cross=(type,fn,desc)=>{
   description=desc
   let t=s(k)
   for(let i=1;i<t.length;i++){
     let [d,y]=t[i],[p,z]=t[i-1]
     let diff=(Date.parse(d)-Date.parse(p))/864e5
     if(!within(d)||diff>(D[k].freq==='M'?42:7))continue
     let rule=fn(y,z)
     if(rule)items.push([d,rule+' · '+show(k,y)])
   }
 }
 if(k==='VIXCLS')cross(k,(y,z)=>y>=30&&z<30?'进入高波动观察区':null,'上穿或达到 30 只代表期权波动升高。结合信用利差与标普回撤观察，不能当作最低点。')
 if(k==='T10Y2Y')cross(k,(y,z)=>y>=0&&z<0?'倒挂解除':y<0&&z>=0?'进入倒挂':null,'转正可能来自短端降息预期，也可能源自长端通胀压力。前者要查就业，后者要查实际利率。')
 if(k==='CNPMI'||k==='CNORDER')cross(k,(y,z)=>y>=50&&z<50?'回到 50 或以上':y<50&&z>=50?'跌至 50 以下':null,'50 为扩张与收缩的分界。新订单先改善，随后要看收入和回款。总量 PMI 不能代表设备行业的实际订单。')
 if(k==='BAMLH0A0HYM2')cross(k,(y,z)=>y>=5&&z<5?'信用压力观察':null,'利差达到 5 个百分点仅为示例。融资环境恶化可能令高波动持续，不能只用情绪判断买点。')
 if(['CNLPR1','CNLPR5','DFEDTARU','IORB'].includes(k))cross(k,(y,z)=>y>z?'利率上调':y<z?'利率下调':null,'图中为相邻收录期的实际变化。公告日与生效日可能不同。银行需同时观察资产收益率和负债成本。')
 if(k==='VIXCLS'||k==='SP500'||k==='DFII10'||k==='DGS10'){
   EV.forEach(e=>{if(within(e.day))items.push([e.day,e.label])})
   if(items.length)description+=' 标有美联储事件的竖线用于比较前后市场变化。'
 }
 items.sort((a,b)=>a[0].localeCompare(b[0]))
 if(items.length){marks=Array.from(new Set(items.map(i=>i[0])));text='<div class="fact tight"><b>图中虚线 · 条件与历史事件</b>'+items.map(([d,m])=>'<small>'+d+'　'+m+'</small>').join('')+'<p>'+description+'</p></div>'}
 else if(description)text='<small>图中窗口未发现可确认的新交叉。'+description+'</small>'
 if(k==='DFII10'&&STATS)more='<p>截至 '+STATS.end+' 的 60 个完整自然月，每月取最后一个收录值。月末实际利率 '+fmt(STATS.last)+'%，其中 '+STATS.n+' 个月不高于该值。高位会提高远期利润的折现压力，订单增长可能抵消影响。</p>'
 return {marks,text:text+more}
}
