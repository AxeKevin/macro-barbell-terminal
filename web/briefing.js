// Read-only editions. UI choices are in memory, separate from the ledger.
let briefState={index:0,topic:'全部',open:1}
const brTopics={'全部':'ledger','金融':'rates','科技':'chip','政治':'bank','军事':'umbrella'}
const briefReset=index=>{briefState={index,topic:'全部',open:1}}
function briefStart(){
 const hash=globalThis.location?.hash||''
 if(hash==='#briefing'){page=7;return}
 const i=BRIEFINGS.findIndex(b=>hash==='#briefing/'+b.date)
 if(i>=0){briefReset(i);page=7}
}
function brRows(){
 const {index,topic}=briefState
 return BRIEFINGS[index].stories.map((story,i)=>[story,i]).filter(([s])=>topic==='全部'||s.topics.includes(topic))
}
const brMask=rows=>rows.reduce((m,[,i])=>m|(1<<i),0)
function briefRoute(k,x){
 if(k==='brDate'&&/^\d{1,2}$/.test(x)&&BRIEFINGS[+x])briefReset(+x)
 if(k==='brTopic'&&Object.hasOwn(brTopics,x)){
   briefState.topic=x
   const first=brRows()[0]
   briefState.open=first?1<<first[1]:0
 }
 if(k==='brStory'&&/^[0-7]$/.test(x)&&BRIEFINGS[briefState.index].stories[+x])briefState.open^=1<<(+x)
 if(k==='brAll'){
   const mask=brMask(brRows())
   briefState.open=(briefState.open&mask)===mask?0:mask
 }
}
function briefCard(){
 const b=BRIEFINGS[0]
 return button('page:7',lsGlyph('orders')+'<span><b>全球要闻早报</b><small>'+b.date.slice(5).replace('-',' 月 ')+' 日 · '+b.stories.length+' 条要闻 · 12 项行情</small></span>›','tx-card br-card')
}
function brSunrise(){
 return '<svg class="br-sun" aria-hidden="true" viewBox="0 0 200 164" fill="none">'+
 '<g stroke="#9edaca" opacity=".45"><circle cx="100" cy="82" r="70"/><ellipse cx="100" cy="82" rx="45" ry="70"/><ellipse cx="100" cy="82" rx="19" ry="70"/>'+
 '<path d="M30 82h140M36 53q64 20 128 0M36 111q64-20 128 0M53 30q47 12 94 0M53 134q47-12 94 0"/></g>'+
 '<g transform="rotate(-23 100 82)"><ellipse cx="100" cy="82" rx="95" ry="24" stroke="#d8f5ea" stroke-width="1.1" opacity=".65"/>'+
 '<ellipse class="br-orbit" cx="100" cy="82" rx="95" ry="24" stroke="#fbcc82" stroke-width="3" stroke-linecap="round" stroke-dasharray="24 385"/>'+
 '<circle cx="187" cy="92" r="5" fill="#ffd48d"/></g><circle cx="67" cy="43" r="3" fill="#aff7cf"/><circle cx="143" cy="103" r="3" fill="#aff7cf"/></svg>'
}
function brStory([s,i]){
 const on=!!(briefState.open&(1<<i))
 return '<article class="br-story'+(on?' br-expanded':'')+'"><h3><button type="button" class="br-headline" data-go="brStory:'+i+'" aria-expanded="'+on+'">'+
 '<span class="br-number">'+String(i+1).padStart(2,'0')+'</span><span><small>'+s.topics.map(esc).join(' · ')+'　'+esc(s.time)+'</small><b>'+esc(s.title)+'</b></span>'+
 '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3 6 5 5 5-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button></h3>'+
 (on?'<div class="br-story-body"><p>'+esc(s.fact)+'</p><div class="br-why"><b>为什么值得关注</b>'+esc(s.why)+'</div>'+
 '<div class="br-sources"><small>'+esc(s.by)+'</small><div class="flex">'+s.sources.map(([name,url])=>link(url,name)).join('')+'</div></div></div>':'')+'</article>'
}
function brSnapshot(b){
 return '<div class="box br-snap"><div class="between"><h2>全球市场快照</h2><small>12 项 · 截至本期</small></div>'+
 '<p class="br-note">涨跌对比上个可比交易日。点击数据来源查看原文，休市或滞后时请看观测日期。</p>'+
 ['中国','美国','全球'].map((area,i)=>'<section><h3>'+area+'</h3>'+b.markets.slice(i*4,i*4+4).map(([,name,value,delta,day,source,url])=>{
  const age=day?(Date.parse(b.date)-Date.parse(day))/86400000:Infinity
  const direction=!delta?'wait':delta[0]==='+'?'plus':/^[−-]/.test(delta)?'minus':'flat'
  return '<div class="br-quote"><div><b>'+esc(name)+'</b><small>'+(day?'<time datetime="'+day+'" class="'+(age>3?'br-old':'')+'">'+day.slice(5)+'</time> · ':'')+(url?link(url,source):'来源待核')+'</small></div>'+
   '<div><b>'+esc(value||'待核')+'</b><small class="br-'+direction+'">'+esc(delta||(value?'涨跌待核':'暂无读数'))+'</small></div></div>'
 }).join('')+'</section>').join('')+'</div>'
}
function briefView(){
 const {index,topic,open}=briefState,b=BRIEFINGS[index],rows=brRows(),mask=brMask(rows)
 const previous=new Date(Date.parse(b.date)-86400000).toISOString().slice(0,10)
 const dateButton=(i,name)=>i<0||!BRIEFINGS[i]?'<button type="button" disabled>'+name+'</button>':button('brDate:'+i,name)
 const picker='<div class="br-picker">'+dateButton(index+1,'上一期')+'<select id="br-issue" aria-label="选择早报日期">'+BRIEFINGS.map((d,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>'+d.date+(i===0?' · 最新':'')+'</option>').join('')+'</select>'+dateButton(index-1,'下一期')+'</div>'
 const pills=Object.keys(brTopics).map(t=>button('brTopic:'+t,lsGlyph(brTopics[t])+t,'',topic===t)).join('')
 const late=b.date<todayBJ&&index===0?'<p class="br-lag">最新收录至 '+b.date+'，本页展示该期发布时的内容。</p>':''
 const more='<section class="box br-more"><h2>后续观察</h2>'+b.watch.map(([copy,name,url])=>'<div><p>'+esc(copy)+'</p>'+link(url,name)+'</div>').join('')+'</section>'
 return '<div class="between br-title"><h1>全球要闻早报</h1>'+picker+'</div>'+late+
 '<header class="br-mast"><div><div class="br-kicker"><span>30 秒速读</span><small>'+previous+' 09:30 至 '+b.date+' 09:30 · 北京时间</small></div>'+
 '<ol>'+b.highlights.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol></div>'+brSunrise()+'</header>'+
 '<div class="br-grid"><div class="br-column"><section class="box br-list"><div class="between"><h2>本期要闻 <small>共 '+rows.length+' 条</small></h2>'+
 (rows.length?button('brAll',(open&mask)===mask?'全部收起':'全部展开','slim'):'')+'</div>'+
 '<div class="filter br-filter" aria-label="按领域筛选">'+pills+'</div>'+
 (rows.length?rows.map(brStory).join(''):'<p class="br-empty">本期未收录该领域的独立报道。</p>')+
 '</section>'+(b.watch.length?more:'')+'</div>'+brSnapshot(b)+'</div>'+
 '<details class="box br-coverage" data-book-code="brief-'+b.date+'"><summary>信息覆盖与数据缺口</summary>'+
 '<ul>'+b.coverage.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details>'
}
