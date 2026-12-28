function createEngine(data,day){
const s=k=>(data[k]||{}).points||[]
const tail=(k,i=1)=>s(k).at(-i)||[null,null],v=(k,i=1)=>tail(k,i)[1],date=k=>tail(k)[0]
const num=x=>typeof x==="number"&&Number.isFinite(x)
function age(k){return date(k)?Math.round((Date.parse(day)-Date.parse(date(k)))/86400000):Infinity}
function usable(k){return !!data[k]&&!data[k].error&&num(v(k))&&age(k)>=0&&age(k)<=({D:4,W:14,M:62}[data[k].freq]||0)}
const risk=(vx,hy,dd)=>!num(vx)||!num(hy)||!num(dd)?['证据不足','不判断恐慌程度，先核对波动率、信用利差和指数回撤。']:hy>=5?['信用压力上升','暂停额外补仓。先复核信用与流动性，超出风险预算的仓位优先降低。']:vx>=30&&dd<=-10?['可研究分批低吸','若风险预算充足且渠道可核验，可从预留资金中分批评估。高波动仍可能延续。']:vx>=30?['波动放大','指数跌幅尚未达到观察条件，先观察，避免把波动率当买点。']:['未见联合触发','不建议仅因情绪变化动用备用金。']
function check(){
 const same=['VIXCLS','BAMLH0A0HYM2','SP500'].every(k=>usable(k)&&date(k)===date('SP500'))
 let samples=s('SP500').slice(-60)
 if(!same||samples.length<60||samples.some((x,i)=>i>0&&Date.parse(x[0])-Date.parse(samples[i-1][0])>7*86400000))return risk()
 return risk(v('VIXCLS'),v('BAMLH0A0HYM2'),100*(v('SP500')/Math.max(...samples.map(x=>x[1]))-1))
}
function plan(p){
 const {now,target,band,dd,cut,thesis,channel}=p
 let invalid=x=>x!==null&&(!num(x)||x<0||x>100)
 if([now,target,band,dd,cut].some(invalid)||cut===0)return ['检查输入','请填写 0 至 100 之间的比例。回撤上限需大于 0。']
 if(thesis==='broken')return now===null?['暂缓交易','先核实是否有持仓，再评估退出或放弃建仓。']:now===0?['放弃建仓','原投资理由已经失效。先重新定义标的和替代方案。']:['暂停买入，考虑退出','原投资逻辑已确认失效。先核实是哪只产品出了问题，再分批减持或替换。如果只是跟踪偏差，避免连带卖出整个资产类别。']
 if(num(cut)&&num(dd)&&dd>=cut)return ['优先降低组合风险','整体回撤已触及你设置的上限。停止风险加码，复核高波动和超配部分，必要时主动减仓。不能由组合回撤直接推断这一只必须清仓。']
 const over=num(now)&&num(target)&&num(band)&&now>target+band
 if(over)return ['考虑主动调减','超出目标区间上沿 '+(now-target-band).toFixed(2)+' 个百分点。先停止向这一侧追加资金。若新增资金无法纠偏或风险集中，考虑分批减回区间。']
 if(thesis==='review')return ['暂停加仓，复核逻辑','先确认这笔持仓在组合里的用途仍然成立，再判断是否需要增加。']
 if(channel==='high')return ['暂缓场内买入','溢价有回落风险。保留原有仓位的独立判断，买入价格过高本身不能推导出清仓。']
 if(channel==='unknown')return ['先核对折溢价','缺少同一产品可比时点的交易价、参考净值和汇率依据，暂不判断是否适合场内买入。']
 if([now,target,band].some(x=>x===null))return ['暂不指定比例','先保留已建立的节奏。明确当前占比、目标和容许偏离后，才可判断是否偏重或不足。']
 if(target===0&&now===0)return ['不配置','你的目标仓位为零。']
 if(now<target-band)return [now===0?'可考虑分批建仓':'新增资金优先补足','距目标区间下沿 '+(target-band-now).toFixed(2)+' 个百分点。确认产品、现金需求与风险承受力后分批处理，不一次补满。']
 return ['处于容许区间','不为配平而频繁买卖。维持原定节奏，等待区间被突破或投资依据出现实质变化。']
}
return {v,date,s,age,tail,num,usable,risk,check,plan}
}
