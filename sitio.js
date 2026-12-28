'use strict';
const one=(q,ctx=document)=>ctx.querySelector(q)
const all=(q,ctx=document)=>Array.from(ctx.querySelectorAll(q))
const nav=one('.primary'),menu=one('.menub'),small=matchMedia('(max-width:850px)')
function openMenu(show){
 nav.classList.toggle('shown',show)
 menu.setAttribute('aria-expanded',String(show))
 menu.setAttribute('aria-label',show?'Cerrar menú':'Abrir menú')
}
menu.addEventListener('click',()=>{openMenu(!nav.classList.contains('shown'));if(nav.classList.contains('shown'))one('a',nav).focus()})
document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('shown')){openMenu(false);menu.focus()}})
document.addEventListener('focusin',e=>{if(!one('.sitehead').contains(e.target))openMenu(false)})
small.addEventListener('change',()=>openMenu(false))
const cases=all('.caseindex details')
cases.forEach((panel,i)=>panel.addEventListener('toggle',()=>{
 if(!panel.open)return
 cases.forEach(d=>{if(d!==panel)d.open=false})
 all('.casephotos img').forEach((pic,j)=>pic.hidden=i!==j)
}))

// Visores accesibles con cierre por teclado o al pulsar fuera de la foto.
for(const panel of all('dialog')){
 one('.dismiss',panel).addEventListener('click',()=>panel.close())
 panel.addEventListener('click',e=>{
  if(e.target!==panel)return
  const box=panel.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close()
 })
}
const wall=one('.wall-toggle'),grid=one('#works')

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const narrow=matchMedia('(max-width:680px)')
const entries=all('.project',grid),viewer=one('#work-modal')
let active=0,group=0
const loops=[]
function stopOutside(){
 for (const loop of loops)loop.check()
}
document.addEventListener('visibilitychange',stopOutside)
window.addEventListener('pageshow',stopOutside)
const pauseOverlays=new MutationObserver(stopOutside)
for(const dialog of all('dialog')) pauseOverlays.observe(dialog,{attributes:true,attributeFilter:['open']})
function rotation(el,amount,render,opts={}){
 const buttons=all('[data-goto]',el),target=opts.touch||el
 const delay=opts.delay||7000
 let index=opts.index||0,elapsed=0,last=0,id=0,inView=false,hover=false,keyboard=false,held=false,pressing=false,paused=false
 const progress=all('.timebar span',el)
 function paint(time){
  progress.forEach((bar,n)=>bar.style.transform=`scaleX(${n===index?time:0})`)
 }
 function present(i,manual=false){
  const count=amount()
  index=(i+count)%count
  elapsed=0
  last=performance.now()
  paint(0)
  buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===index)))
  render(index,manual)
  check()
 }
 function play(t){
  if(!id)return
  if(t>=last)elapsed+=Math.min(t-last,160)
  last=t
  if(elapsed>=delay)present(index+1)
  else if(progress.length)paint(elapsed/delay)
  if(id)id=requestAnimationFrame(play)
 }
 function check(){
  const on=!held&&!pressing&&!paused&&!reduced.matches&&!document.hidden&&inView&&!one('dialog[open]')&&!hover&&!keyboard
  el.classList.toggle('running',on)
  if(on&&!id){last=performance.now();id=requestAnimationFrame(play)}
  if(!on&&id){cancelAnimationFrame(id);id=0}
 }
 function jump(i){
  if(held&&opts.onUser)opts.onUser()
  held=false
  present(i,true)
 }
 buttons.forEach(b=>b.addEventListener('click',()=>jump(Number(b.dataset.goto))))
 el.tabIndex=0
 el.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Space')
 el.setAttribute('aria-description','Usa las flechas del teclado para cambiar de imagen y la barra espaciadora para detener o reanudar el avance.')
 swipeControl(target,d=>jump(index+d),state=>{pressing=state;check()})
 arrowControl(el,d=>jump(index+d))
 el.addEventListener('keydown',e=>{
  if(e.key===' '&&e.target===el){
   e.preventDefault()
   if(!e.repeat){paused=!paused;keyboard=false;check()}
  }
 })
 el.addEventListener('focusin',e=>{keyboard=e.target!==el&&e.target.matches(':focus-visible');check()})
 el.addEventListener('focusout',()=>{keyboard=false;check()})
 if(el.classList.contains('portfolio')){
  grid.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest('.project-btn')){hover=true;check()}})
  grid.addEventListener('pointerleave',()=>{hover=false;check()})
 }
 reduced.addEventListener('change',check)
 const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting&&entry.intersectionRatio>.04;check()},{threshold:[0,.05,.2]})
 observer.observe(target)
 const api={check,reset:i=>present(i),hold:i=>{held=true;present(i)},release:()=>{held=false;check()}}
 loops.push(api)
 present(index)
 return api
}
function switchScene(items,index){
 items.forEach((item,i)=>{
  const isCurrent=item.classList.contains('current')
  if(isCurrent!== (i===index)){
   item.classList.toggle('previous',isCurrent)
   item.classList.toggle('current',i===index)
  }else if(!isCurrent)item.classList.remove('previous')
  item.setAttribute('aria-hidden',String(i!==index))
 })
}
if(one('.portfolio.carousel')){
 const size=()=>narrow.matches?1:3
 const roll=rotation(one('.portfolio'),()=>entries.length/size(),i=>{
  const focused=entries.findIndex(entry=>entry.contains(document.activeElement))
  group=i
  entries.forEach((entry,j)=>entry.hidden=Math.floor(j/size())!==group)
  if(focused>=0&&entries[focused].hidden)one('button',entries[group*size()+focused%size()]).focus({preventScroll:true})
 },{touch:grid,delay:7300})
 narrow.addEventListener('change',()=>roll.reset(narrow.matches?group*3:Math.floor(group/3)))
}
const hero=one('.hero')
if(hero)rotation(hero,()=>2,i=>switchScene(all('.scene',hero),i))
const triptych=one('.triptych')
if(triptych)rotation(triptych,()=>2,i=>all('.crop').forEach(box=>switchScene(all('img',box),i)),{delay:8200})
const expo=one('.exhibit')
if(expo){
 const picks=all('.edition'),parts=all('.frame',expo)
 const cover=rotation(expo,()=>parts.length,i=>{
  switchScene(parts,i)
  picks.forEach((row,k)=>row.classList.toggle('lit',i===k))
 },{onUser(){picks.forEach(p=>p.open=false)}})
 for(const [i,pick] of picks.entries())pick.addEventListener('toggle',()=>{
  if(!pick.open){if(!picks.some(p=>p.open))cover.release();return}
  picks.forEach(p=>{if(p!==pick)p.open=false})
  cover.hold(i)
  requestAnimationFrame(()=>{
   const box=pick.getBoundingClientRect()
   if(box.y<0||box.bottom>window.innerHeight)pick.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
  })
 })
}
const cinema=one('.cinema')
if(cinema){
 const button=one('.show-project'),options=all('.reel-entry',cinema),openServices=one('.film-actions a')
 rotation(cinema,()=>options.length,(i,manual)=>{
  switchScene(all('.take',cinema),i)
  one('h1').setAttribute('aria-live',manual?'polite':'off')
  all('h1 span').forEach((s,k)=>s.hidden=k!==i)
  button.dataset.project=options[i].dataset.view
  openServices.dataset.tab=String(i)
  openServices.setAttribute('aria-label','Ver servicios de '+one('strong',options[i]).textContent)
  button.setAttribute('aria-label','Ver trabajo de '+one('strong',options[i]).textContent)
 },{index:1,delay:7600})
 button.addEventListener('click',()=>{
  active=+button.dataset.project
  movePhoto(0)
  viewer.showModal()
 })
 const tabs=all('[role=tab]')
 openServices.addEventListener('click',()=>choose(+openServices.dataset.tab))
 function choose(i,focus=false){
  tabs.forEach((tab,n)=>{
   tab.setAttribute('aria-selected',String(i===n))
   tab.tabIndex=i===n?0:-1
   document.getElementById(tab.getAttribute('aria-controls')).hidden=n!==i
  })
  if(focus)tabs[i].focus()
 }
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>choose(i))
  tab.addEventListener('keydown',event=>{
   const k=event.key, next={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[k]
   if(next!==undefined){event.preventDefault();choose(next,true)}
  })
 })
}
function animateTotals(){
 const row=one('.totals')
 const counters=all('[data-num]',row)
 if(reduced.matches)return
 const watch=new IntersectionObserver(([part])=>{
  if(!part.isIntersecting)return
  watch.disconnect()
  const started=performance.now()
  function tick(t){
   const v=reduced.matches?1:Math.min(1,Math.max(0,(t-started)/980))
   counters.forEach(n=>{const value=String(Math.round((1-(1-v)**3)*Number(n.dataset.num)));if(n.textContent!==value)n.textContent=value})
   if(v<1)requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 },{threshold:.24})
 watch.observe(row)
}
animateTotals()
function movePhoto(step){
 active=(active+step+entries.length)%entries.length
 const item=entries[active],img=one('img',item).cloneNode(true)
 img.loading='eager'
 const area=one('.viewer-img',viewer)
 area.classList.toggle('trench',item.dataset.file==='zanja')
 area.replaceChildren(img)

 one('.byline',viewer).textContent=one('.byline',item).textContent
 one('#work-name').textContent=one('.project-name',item).textContent
 one('#work-info').textContent=one('p',item).textContent
 one('.original',viewer).href=one('a',item).href
 viewer.scrollTop=0
}
entries.forEach((item,index)=>one('button',item).addEventListener('click',()=>{
 active=index
 movePhoto(0)
 viewer.showModal()
}))
viewer.addEventListener('close',()=>one('.viewer-img',viewer).replaceChildren())

function arrowControl(el,move){
 el.addEventListener('keydown',e=>{
  if(!['ArrowRight','ArrowLeft'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey)return
  e.preventDefault()
  move(e.key==='ArrowRight'?1:-1)
 })
}
function swipeControl(el,move,onHold=()=>{}){
 let start=null,cancelClick=false
 el.addEventListener('dragstart',event=>event.preventDefault())
 el.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  cancelClick=false
  start={id:e.pointerId,x:e.clientX,y:e.clientY}
  onHold(true)
 })
 function stop(){
  if(!start)return
  start=null
  onHold(false)
 }
 window.addEventListener('pointercancel',stop)
 window.addEventListener('blur',stop)
 window.addEventListener('pointerup',e=>{
  if(!start||e.pointerId!==start.id)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  stop()
  if(Math.abs(dx)<45||Math.abs(dx)<1.6*Math.abs(dy))return
  cancelClick=true
  move(dx<0?1:-1)
  setTimeout(()=>cancelClick=false,400)
 },true)
 el.addEventListener('click',event=>{
  if(!cancelClick||event.detail===0)return
  event.preventDefault()
  event.stopImmediatePropagation()
  cancelClick=false
 },true)
}

arrowControl(viewer,movePhoto)
swipeControl(one('.viewer-img',viewer),movePhoto)
one('.viewer-img',viewer).addEventListener('click',()=>movePhoto(1))
if(wall)wall.addEventListener('click',()=>{
 const show=wall.getAttribute('aria-expanded')!=='true'
 wall.setAttribute('aria-expanded',String(show))
 one('span',wall).textContent=show?'Ver menos':'Ver todos'
 entries.slice(6).forEach(el=>{el.hidden=!show})
})
