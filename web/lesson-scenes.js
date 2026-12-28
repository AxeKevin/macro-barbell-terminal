// These are self-contained teaching examples. Never use a quote as a scenario input.
const sceneChoices=[
 ['同一篮菜，三年对比',['看价格','看涨幅']],
 ['五年后能收到多少钱？',['100 元','90 元']],
 ['新订单指数从 48 回升到…',['49','50','51']],
 ['每股分红固定为 4 元',['股价 100 元','股价 80 元']],
 ['同样的起伏，两种走法',['向上波动','向下波动']],
 ['借入 30 亿元后，偿还多少？',['35 亿','20 亿']],
 ['美元金价涨 2%，美元兑人民币',['跌 4%','涨 2%']],
 ['什么推高了油价？',['需求增加','供应减少']],
 ['净值不变，买入溢价选多少？',['0%','3%','6%']]
]
function lessonCover(p,c){
 const x=p%3*50,y=Math.floor(p/3)*50
 const clauses=c.title.split(/(?<=，)/).map(part=>'<span>'+esc(part)+'</span>').join('')
 return '<header class="ls-hero"><div class="ls-kicker"><b>第 '+learnNum(p)+' 课</b><span>'+c.topic+'</span></div>'+
  '<h2 aria-label="'+esc(c.title)+'">'+clauses+'</h2><p>'+esc(c.lead)+'</p>'+
  '<div class="ls-art" aria-hidden="true"><i></i><span style="background-position:'+x+'% '+y+'%"></span></div></header>'
}
// Heights are proportional to values, always from zero. Missing bases are left empty.
function sceneBars(rows,ceiling){
 return '<div class="sc-bars">'+rows.map(([label,val,display,hot],idx)=>
  '<div class="sc-col'+(hot?' sc-hot':'')+'" style="--order:'+idx+'"><div class="sc-pillar"><b>'+display+'</b>'+
  '<i style="height:'+(val==null?0:val/ceiling*100)+'%"></i></div><small>'+label+'</small></div>').join('')+'</div>'
}
function sceneFlow(items){
 return '<div class="sc-flow">'+items.map(([icon,top,below],idx)=>'<div style="--order:'+idx+'">'+
  lsGlyph(icon)+'<b>'+top+'</b><small>'+below+'</small></div>').join('')+'</div>'
}
function scenePMI(n){
 return '<div class="sc-ruler"><div class="sc-scale"><span>收缩</span><b>50</b><span>扩张</span></div>'+
  '<div class="sc-rail"><i style="left:'+((n-46)*12.5)+'%"><b>'+n+'</b></i></div>'+
  '<div class="sc-scale"><small>46</small><small>54</small></div></div>'
}
function sceneWave(down){
 // Mirror a stylised path around the start line. Neither trace is a forecast.
 const pts=[0,12,4,23,11,31,17,22,14,38,29,46]
 const points=pts.map((x,i)=>(10+24*i)+','+(56+(down?x:-x)))
 return '<div class="sc-wave"><svg aria-hidden="true" viewBox="0 0 284 112" fill="none">'+
  '<path d="M10 10H274M10 102H274" stroke="currentColor" opacity=".12"/><path d="M10 56H274" stroke="currentColor" stroke-dasharray="4 4" opacity=".55"/>'+
  '<polyline points="'+points.join(' ')+'" pathLength="1" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'+
  '<circle cx="10" cy="56" r="4" fill="currentColor"/><circle cx="274" cy="'+(down?102:10)+'" r="5" fill="currentColor"/></svg>'+
  '<small>虚线为起点 · 仅示意波动方向</small></div>'
}
function sceneLedger(repay){
 const total=130-repay
 const items=[['原欠',0,100,'100'],['借入',100,30,'+30'],['偿还',total,repay,'−'+repay],['还欠',0,total,total]]
 return '<div class="sc-ledger">'+items.map(([label,start,h,number],idx)=>
  '<div style="--order:'+idx+';--start:'+start/1.3+'%;--size:'+h/1.3+'%"><i><b>'+number+'</b></i><small>'+label+'</small></div>').join('')+'</div>'
}
function lessonExample(p,j){
 const signed=x=>(x>0?'+':'')+x.toFixed(2).replace('-','−')+'%'
 switch(p){
  case 0:
   return j?[sceneBars([['第一年',null,'无上年值'],['第二年',10,'10%'],['第三年',5,'5%',true]],10),
    '涨幅少了','5 个百分点','第三年仍涨了 5%。涨得慢了，买菜却还要多花钱。']:
    [sceneBars([['第一年',100,'100 元'],['第二年',110,'110 元'],['第三年',115.5,'115.5 元',true]],115.5),
     '第三年比第二年多花','5.5 元','同月的菜价从 110 元涨到 115.5 元。切到「看涨幅」，哪一年涨得更快？']
  case 1:{
   const amount=j?90:100,prev=100/1.05**5,now=amount/1.03**5
   return [sceneBars([['原来 · 折现率 5%',prev,prev.toFixed(2)+' 元'],['现在 · 折现率 3%',now,now.toFixed(2)+' 元',true]],90),
    '折现率调低后，现值'+(now>prev?'增加':'减少'),Math.abs(now-prev).toFixed(2)+' 元',
    j?'原先预计收 100 元，现在只能收 90 元。收入缩水抵消了折现率降低的好处。':'同样是五年后的 100 元，折现率越低，今天的价值越高。']
  }
  case 2:return [scenePMI(49+j),'指数从 48 升到 '+(49+j),['仍在收缩','恰好持平','转为扩张'][j],
   ['指数虽然回升，却仍低于 50。订单减少的情况有所缓和。','50 是扩张与收缩的分界，不能据此断定每家公司的订单都没变。','高于 50，说明订单总体扩张。超出 1 点不等于订单金额增长 1%。'][j]]
  case 3:{
   const price=j?80:100,rate=400/price
   return [sceneBars([['原股息率 · 100 元',4,'4%'],['现股息率 · '+price+' 元',rate,rate+'%',true]],5),
    '每股实际分到','4 元','4 ÷ '+price+' = '+rate+'%。'+(j?'变的是股价，股息率上升，每股分红没变。':'把股价换成 80 元，看看股息率如何变化。')]
  }
  case 4:return [sceneWave(j),'假如波动幅度相同',j?'也可能跌':'也可能涨',
   '切换方向，线条的起伏幅度不变。只知道 VIX 很高，猜不出市场会往哪边走。']
  case 5:{
   const repay=j?20:35
   return [sceneLedger(repay),'收盘余额（单位为亿元）',(130-repay)+' 亿元',
    '100 + 30 − '+repay+' = '+(130-repay)+'。'+(j?'还得比借得少，余额增加了 10 亿元。':'还得比借得多，余额少了 5 亿元。')]
  }
  case 6:{
   const fx=j?1.02:.96,delta=(1.02*fx-1)*100
   return [sceneFlow([['gold','+2%','美元金价'],['currency',j?'+2%':'−4%','美元兑人民币'],['cash',signed(delta),'人民币金价']]),
    '人民币换算价变化',signed(delta),'同一重量下，1.02 × '+fx.toFixed(2)+' − 1 = '+signed(delta)+'。这里忽略境内外价差。']
  }
  case 7:return [sceneFlow(j?[['oil','供应减少','原油减产'],['trend','油价上涨','其他条件不变'],['factory','成本上升','用油企业']]:
   [['orders','需求增加','用油增多'],['trend','油价上涨','其他条件不变'],['factory','查订单','核对需求']]),
   '要验证这个解释，先查',j?'产量与库存':'开工与订单',j?'若产量下滑、库存也在消耗，供应紧张的解释更有依据。':'若工厂开工增加、订单改善，需求回暖的解释更有依据。']
  case 8:{
   const cost=1+j*.03,loss=(1/cost-1)*100
   return [sceneBars([['买入价',cost,cost.toFixed(2)+' 元'],['净值卖出',1,'1.00 元',true]],1.06),
    '溢价消失后的回报',signed(loss),'净值保持 1 元。1.00 ÷ '+cost.toFixed(2)+' − 1 = '+signed(loss)+'。未计费用和汇率变化。']
  }
 }
}
function lessonLab(p){
 const j=learning.demo,[question,options]=sceneChoices[p]
 const [chart,caption,number,explanation]=lessonExample(p,j)
 return '<section class="sc-demo" aria-label="互动图解 · 假设情景"><div class="between sc-top"><div><small>互动图解 · 假设情景</small><h3>'+question+'</h3></div>'+
  '<div class="sc-options" role="group" aria-label="'+question+'">'+options.map((o,i)=>button('demo:'+i,o,'',j===i)).join('')+'</div></div>'+
  '<div class="sc-view"><div class="sc-drawing">'+chart+'</div><div class="sc-answer" aria-live="polite" aria-atomic="true"><small>'+caption+'</small><strong>'+number+'</strong><p>'+explanation+'</p></div></div></section>'
}
