// Keep application chrome and focused controls mounted. No form values are
// written to the URL, browser history or any browser storage.
function createDeskMotion(root) {
 const doc=root.ownerDocument, win=doc?.defaultView
 const hasDOM=Boolean(win&&doc.createElement)
 const reduce=()=>!hasDOM||!!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const keys=['data-go','data-ledger','data-shock','data-sim','data-input','data-mkwin','id']
 let mounted=false,active=null,revision=0,lastAction=null,simulation=null
 function rememberSimulation(){
   simulation=Array.from(root.querySelectorAll('[data-sim]'),input=>input.value)
   return sim(simulation)
 }
 function resetSimulation(){simulation=null}
 const panel=()=>root.querySelector('.inner')
 const navHeight=()=>root.querySelector('.jbhead')?.getBoundingClientRect().height||0
 const scrollY=()=>win?.scrollY||0
 const yOf=el=>el?el.getBoundingClientRect().top+scrollY():0
 const detailKey=(el,i)=>el.dataset.bookCode||i
 function toTop(){
   if(hasDOM)win.scrollTo({top:Math.max(0,yOf(root)-12),behavior:reduce()?'instant':'smooth'})
 }
 function focusInfo(node) {
   if(!node||!root.contains(node))return null
   const key=keys.find(k=>node.hasAttribute(k))
   if(!key)return null
   const value=node.getAttribute(key)
   const slot=Array.from(root.querySelectorAll('['+key+']')).filter(b=>b.getAttribute(key)===value).indexOf(node)
   return {key,value,slot}
 }
 function findFocus(info) {
   if(!info)return null
   return Array.from(root.querySelectorAll('['+info.key+']')).filter(b=>b.getAttribute(info.key)===info.value)[info.slot]
 }
 if(hasDOM)root.addEventListener('click',event=>{
    lastAction=event.target.closest('button[data-go],[data-ledger]')
    // Safari doesn't focus buttons on mouse clicks. Keep the trigger for this event only.
    const button=lastAction
    win.setTimeout(()=>{if(lastAction===button)lastAction=null},0)
 },true)
 function patch(node,next){
   if(node.nodeType!==next.nodeType||node.nodeName!==next.nodeName){
     node.replaceWith(next)
     return
   }
   if(node.nodeType!==1){
     if(node.nodeValue!==next.nodeValue)node.nodeValue=next.nodeValue
     return
   }
   if(node.localName==='svg'){
     if(!node.isEqualNode(next))node.replaceWith(next)
     return
   }
   const toggle=node.localName==='details'&&node.dataset.bookCode===next.dataset.bookCode
   for(const {name} of Array.from(node.attributes)){
     if(!next.hasAttribute(name)&&!(toggle&&name==='open'))node.removeAttribute(name)
   }
   for(const {name,value} of next.attributes){
     // Keep the reader's open/closed steps when switching examples or answering.
     if(toggle&&name==='open'&&node.closest('.ls-thread'))continue
     if(node.getAttribute(name)!==value)node.setAttribute(name,value)
   }
   // Update live control properties as well as default attributes: browsers
   // detach the two after the first edit, including a change back to blank.
   if(node.localName==='input'&&node.type!=='file'){
     if(next.hasAttribute('value')&&node.value!==next.value)node.value=next.value
     if(/^(checkbox|radio)$/.test(node.type))node.checked=next.checked
   }
   const at=Array.from(node.childNodes), to=Array.from(next.childNodes)
   for(let i=0;i<Math.max(at.length,to.length);i++){
     if(!to[i])at[i].remove()
     else if(!at[i])node.append(to[i])
     else patch(at[i],to[i])
   }
   if(node.localName==='select'&&!node.multiple){
     const wanted=Array.from(node.options).findIndex(o=>o.hasAttribute('selected'))
     if(wanted>=0)node.selectedIndex=wanted
   }
 }
 function prepare(el){
   const hdr=el.querySelector('.jbhead')
   hdr?.querySelector('nav')?.setAttribute('aria-label','主要栏目')
   hdr?.querySelectorAll('button[data-go]').forEach(b=>{
     if(b.getAttribute('aria-pressed')==='true')b.setAttribute('aria-current','page')
   })
 }
 function draw(html,opts={}){
   if(!hasDOM){root.innerHTML=html;return}
   const kind=opts.kind||'local', moving=kind==='page'||kind==='back'
   const id=++revision
   active?.skipTransition()
   active=null
   if(!mounted){
     root.innerHTML=html
     prepare(root)
     const live=doc.createElement('div')
     live.className='jbAnnounce'
     live.setAttribute('role','status')
     live.setAttribute('aria-atomic','true')
     root.append(live)
     mounted=true
     return
   }
   const part=doc.createElement('template')
   part.innerHTML=html
   const next=part.content
   prepare(next)
   const ranged=opts.range&&next.querySelector('.mk-window')
   if(ranged&&typeof mkWindow==='function'){
     ranged.innerHTML=mkWindow(ranged.dataset.metric,opts.range)
   }
   const result=simulation&&next.querySelector('#sim')
   if(result){
     next.querySelectorAll('[data-sim]').forEach((input,i)=>input.setAttribute('value',simulation[i]??''))
     result.innerHTML=sim(simulation)
   }
   const previous=focusInfo(doc.activeElement)
   const fromNav=!!(lastAction||doc.activeElement)?.closest?.('.jdnav')
   const update=(snapshot=false)=>{
     if(id!==revision)return
     const content=panel(),fresh=next.querySelector('.inner')
     const oldY=scrollY()
     const activeButton=lastAction||doc.activeElement
     const fromY=!moving&&activeButton&&content.contains(activeButton)?activeButton.getBoundingClientRect().top:null
     for(const selector of ['.jbhead','.foot']){
       const el=root.querySelector(selector),replacement=next.querySelector(selector)
       if(el&&replacement)patch(el,replacement)
     }
     if(moving)content.replaceChildren(...Array.from(fresh.childNodes))
     else patch(content,fresh)
     if(opts.expanded)root.querySelectorAll('details').forEach((el,i)=>{el.open=opts.expanded.includes(detailKey(el,i))})
     if(moving){
       const anchor=opts.anchor&&content.querySelector(opts.anchor)
       const y=Number.isFinite(opts.y)?opts.y:anchor?yOf(anchor)-navHeight()-12:Math.max(0,yOf(root)-28)
       const target=findFocus(opts.focus)||(fromNav&&kind!=='back'?root.querySelector('.jdnav [aria-current]'):null)||anchor||content.querySelector('h1,h2')||content
       if(target.tabIndex<0&&!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1')
       target.focus?.({preventScroll:true})
       const delta=Math.abs(y-oldY)
       if(delta>1)win.scrollTo({top:Math.max(0,y),behavior:snapshot||reduce()||delta>=win.innerHeight*.65?'instant':'smooth'})
     } else {
       if(previous&&!root.contains(doc.activeElement))findFocus(previous)?.focus({preventScroll:true})
       if(fromY!==null&&activeButton.isConnected){
         const dy=activeButton.getBoundingClientRect().top-fromY
         if(Math.abs(dy)>2&&Math.abs(dy)<win.innerHeight)win.scrollBy({top:dy,behavior:'instant'})
       }
     }
     if(opts.label)root.querySelector('.jbAnnounce').textContent=opts.label
     if(!reduce()&&!snapshot){
       const elements=moving?[content]:kind==='chart'?[...content.querySelectorAll('.mk-plot, .chartnum, .mk-detail .n, .mk-stats')]:[]
       for(const el of elements){
         el.getAnimations?.().filter(a=>a.id==='jb-enter').forEach(a=>a.cancel())
         el.animate?.([{opacity:moving ? .34 : .55,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{id:'jb-enter',duration:moving?205:170,easing:'cubic-bezier(.2,.7,.28,1)'})
       }
     }
   }
   // Snapshot old pixels before repositioning a long page. Never leave an
   // outgoing interactive copy on screen. An interrupted visit can't win.
   if(moving&&!opts.privateView&&!fromNav&&!reduce()&&doc.startViewTransition&&doc.visibilityState!=='hidden'&&win.top===win){
     let updated=false
     try{
       const vt=doc.startViewTransition(()=>{updated=true;update(true)})
       active=vt
       vt.ready.catch(()=>{})
       vt.finished.catch(()=>{}).finally(()=>{if(active===vt)active=null})
       return
     }catch(err){if(updated)throw err}
   }
   update()
 }
 function navigator({read,restore,render,label}){
   const stack=[{state:read(),label:label()}]
   let pos=0,api=null
   // Only a unique session marker and a position are sent to the browser.
   const token=hasDOM?String(Date.now())+Math.random().toString(36).slice(2):''
   const mark=()=>({jbSession:token,position:pos})
   function capture(){
     const e=stack[pos]
     e.state=read()
     e.label=label()
     if(hasDOM){
       if(root.querySelector('[data-private-panel]')){
         e.y=0;e.focus=null;e.expanded=[];e.range=null
         return
       }
       e.y=scrollY()
       e.focus=focusInfo(lastAction||doc.activeElement)
       e.expanded=Array.from(root.querySelectorAll('details')).flatMap((el,i)=>el.open?[detailKey(el,i)]:[])
       e.range=Number(root.querySelector('[data-mkwin][aria-pressed="true"]')?.dataset.mkwin)||null
     }
   }
   function visit(i){
     if(!stack[i]||pos===i)return
     capture()
     pos=i
     const e=stack[i]
     restore(e.state)
     render({kind:'back',y:e.y??0,focus:e.focus,expanded:e.expanded||[],range:e.range,label:e.label})
   }
   if(hasDOM&&win.top===win){
     try{
       api=win.history
       api.replaceState(mark(),'')
       api.scrollRestoration='manual'
       win.addEventListener('popstate',e=>{if(e.state?.jbSession===token)visit(e.state.position)})
     } catch{api=null}
   }
   function commit(opts={}){
     if(opts.push){
       stack.splice(pos+1)
       stack.push({state:read(),label:label(),returnLabel:opts.nested?stack[pos].label:''})
       pos++
       try{api?.pushState(mark(),'')}catch{api=null}
     }else{
       stack[pos].state=read()
       stack[pos].label=label()
     }
     render({...opts,label:opts.label??label()})
   }
   function back(){
     if(pos<=0)return
     if(api?.state?.jbSession===token){api.back();return}
     visit(pos-1)
   }
   return {capture,commit,back,get returnLabel(){return stack[pos].returnLabel||''}}
 }
 return {draw,navigator,toTop,rememberSimulation,resetSimulation}
}
