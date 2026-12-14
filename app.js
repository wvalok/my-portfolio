const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const menu = $('#navigation'), viewer = $('#viewer')
$('#menu').onclick = () => {
  menu.showModal()
  $('#menu').setAttribute('aria-expanded','true')
}
menu.onclose = () => $('#menu').setAttribute('aria-expanded','false')
all('.close, nav a').forEach(el => el.addEventListener('click', () => el.closest('dialog').close()))

// Everything below is driven by native scrolling, including touch and keyboard.
const motion = $('#motion'), root = document.documentElement
const hero = $('#home'), cover = $('.cover'), scenery = $('.scenery')
const lens = scenery.cloneNode(true)
lens.classList.add('lens')
lens.setAttribute('aria-hidden','true')
scenery.after(lens)
let lensX=0,lensY=0,targetX=0,targetY=0,r=0,targetR=0,loop=0
function paintLens(){
  lensX+=(targetX-lensX)*.2
  lensY+=(targetY-lensY)*.2
  r+=(targetR-r)*.17
  lens.style.setProperty('--x',lensX+'px')
  lens.style.setProperty('--y',lensY+'px')
  lens.style.setProperty('--r',(r<.2?0:r)+'px')
  loop=Math.abs(r-targetR)+Math.abs(targetX-lensX)+Math.abs(targetY-lensY)>.15?requestAnimationFrame(paintLens):0
}
function light(e){
  if(!enabled || scrollY>20 || e.target.closest('button,a'))return dim()
  const box=cover.getBoundingClientRect()
  targetX=e.clientX-box.left
  targetY=e.clientY-box.top
  if(r<1){lensX=targetX;lensY=targetY}
  targetR=Math.min(185,box.width*.17)
  if(!loop) loop=requestAnimationFrame(paintLens)
}
function dim(){
  if(!targetR)return
  targetR=0
  if(!loop)loop=requestAnimationFrame(paintLens)
}
cover.addEventListener('pointermove',light)
cover.addEventListener('pointerdown',light)
cover.addEventListener('pointerleave',dim)
cover.addEventListener('pointercancel',dim)
cover.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')dim()})
const names = all('h1 > span'), sub = $('.intro p')
const about = $('#about'), portrait = $('.portrait'), bio = $('.bio')
const gallery = $('#gallery'), stage = $('.stage'), track = $('.grid')
const galleryImages = all('.grid button img'), play = $('#play')
const clamp = x => Math.min(1,Math.max(0,x))
const smooth = x => { const t=clamp(x); return t*t*(3-2*t) }
const mix = (el, transform, opacity=1) => {
  el.style.transform = transform
  el.style.opacity = opacity
}
const story=$('.story'), paper=$('.paper'), signature=$('.sky-sign')
const layer=scenery.querySelector('.layer'), profile=layer.querySelector('img')
const titleRows=all('.statement > div'), contour=$('.contours')
const intro=$('.intro'), base=$('.base')
let inkProgress=0, lastInkTime=0
function drawStory(t,w,h){
  // Match the portrait's eye line as the full-bleed image shrinks to its final frame.
  const compact=w/h<.86
  const extra=smooth((t-1.15)/.64)
  const frameWidth=(compact ? Math.min(w*.79,h*.66) : Math.min(w*.401,h*.73))*(1-.17*extra)
  const frameHeight=frameWidth*(compact ? .93 : .635)
  const frameY=h*.52
  const photoWidth=profile.offsetWidth
  const eyeX=profile.offsetLeft
  const eyeY=profile.offsetTop+.112*photoWidth
  const fold=smooth((t-.23)/.8)
  const dissolve=smooth((t-.22)/.38)
  const zoom=1+.07*smooth(t/.25)
  const scale=zoom*(1-fold)+fold*(frameWidth*(compact?2.57:2.1)/Math.max(1,photoWidth))
  const dx=eyeX*(1-scale)+(w*.5-eyeX)*fold
  const dy=eyeY*(1-scale)+(frameY-eyeY)*fold
  const left=fold*(w-frameWidth)/2
  const top=fold*(frameY-frameHeight/2)
  const bottom=fold*(h-frameY-frameHeight/2)
  if(t>.015)dim()
  scenery.style.clipPath='inset('+top+'px '+left+'px '+bottom+'px)'
  layer.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')'
  scenery.style.setProperty('--fold',fold)
  mix(names[0],'translateX('+(-85*t)+'%)',1-smooth((t-.02)/.33))
  mix(names[1],'translateX('+(70*t)+'%)',1-smooth(t/.29))
  mix(sub,'translateY('+(-t*140)+'px)',1-smooth(t*5))
  mix(base,'translateY('+(t*50)+'px)',1-smooth(t*5))
  base.inert=t>=.2
  const distance=Math.min(t,2.3)
  paper.style.opacity=dissolve
  mix(titleRows[0],'translateX('+(-distance*23)+'vw)')
  mix(titleRows[1],'translateX('+(-54+distance*22)+'vw)')
  mix(contour,'translate3d(0,'+(-4*distance)+'%,0) scale(1.22)')
  // Follow wheel and trackpad movement with a short, frame-rate-independent ease.
  const target=clamp((t-.47)/.55)
  const now=performance.now()
  const dt=Math.min(48,now-lastInkTime)
  lastInkTime=now
  inkProgress+=(target-inkProgress)*(1-Math.exp(-dt/80))
  if(Math.abs(target-inkProgress)<.0006)inkProgress=target
  else queue()
  signature.style.width=(frameWidth*(compact?1.08:1.06)*(1+extra*(compact ? .28 : .45)))+'px'
  signature.style.setProperty('--draw',1-inkProgress)
  signature.style.opacity=smooth((t-.45)/.1)
}
function resetStory(){
  dim()
  base.inert=false
  lastInkTime=inkProgress=0
  for(const el of [scenery,layer,signature,paper,contour,base,sub,...titleRows,...names]){
    el.removeAttribute('style')
  }
}

let enabled = !reduced.matches, pending = false
function update(){
  pending=false
  if(!enabled) return
  const h=innerHeight
  const top=hero.getBoundingClientRect().top
  const aboutY=about.getBoundingClientRect().top
  const photoY=aboutY+portrait.offsetTop
  const bioY=aboutY+bio.offsetTop
  const galleryY=gallery.getBoundingClientRect().top
  const playY=play.getBoundingClientRect().top
  const travel=gallery.offsetHeight-stage.offsetHeight
  const shift=track.scrollWidth-stage.clientWidth
  const t=Math.min(2.5,Math.max(0,-top/cover.offsetHeight))
  const p=clamp((h-photoY)/(.84*h))
  const b=clamp((h-bioY)/(.68*h))
  const g=travel>0?clamp(-galleryY/travel):0
  const reveal=smooth((h-galleryY)/(.8*h))
  const end=smooth((h-playY)/(.72*h))
  drawStory(t,cover.clientWidth,cover.offsetHeight)
  bio.style.setProperty('--crop',100*(1-smooth(b))+'%')
  portrait.style.setProperty('--edge',55*(1-smooth(p*1.45))+'%')
  mix(portrait,'translateY('+(1-p)*14+'%) rotate('+(-13+16*p)+'deg) scale('+(.75+.25*p)+')')
  mix(bio,'translateX('+(1-smooth(b))*19+'%)',.15+.85*smooth(b))
  mix($('.section-title h2'),'translateX('+(-60*(1-reveal)+g*15)+'%)')
  if(travel>0){
    mix(track,'translate3d('+(-Math.max(0,shift)*g)+'px,0,0)')
    galleryImages[0].style.translate=(-6+12*g)+'% 0'
    galleryImages[1].style.translate=(-6+12*g)+'% 0'
    $('.film-progress').style.transform='scaleX('+(.5+.5*g)+')'
  }else{
    track.style.transform=''
    galleryImages.forEach(img=>img.style.translate='')
  }
  mix($('.playhead h2'),'translateX('+(1-end)*40+'%)')
  mix($('#dots'),'scale('+(0.72+.28*end)+')',.25+.75*end)
}
function queue(){
  if(!pending && enabled){pending=true;requestAnimationFrame(update)}
}
function setMotion(value){
  enabled=value
  root.classList.toggle('motion',enabled)
  root.classList.toggle('still',!enabled)
  motion.setAttribute('aria-pressed',enabled)
  $('#motionText').textContent=enabled?'Motion on':'Motion off'
  $('.explore').href=enabled?'#signature':'#about'
  if(enabled) cover.insertBefore(story,scenery)
  else {
    hero.append(story)
    resetStory()
    for(const el of [portrait,bio,$('.section-title h2'),track,...galleryImages,$('.film-progress'),$('.playhead h2'),$('#dots')]){
      el.style.transform=el.style.opacity=el.style.translate=''
    }
  }
  queue()
}
motion.onclick=()=>setMotion(!enabled)
reduced.addEventListener('change',e=>setMotion(!e.matches))
addEventListener('scroll',queue,{passive:true})
addEventListener('resize',queue)
addEventListener('load',queue)
document.fonts.ready.then(queue)
setMotion(enabled)
setTimeout(()=>$('#shutter')?.remove(),2300)
track.addEventListener('focusin',e=>{
  if(!enabled || !e.target.matches(':focus-visible') || gallery.offsetHeight<=stage.offsetHeight) return
  const distance=e.target===track.firstElementChild?0:gallery.offsetHeight-stage.offsetHeight
  window.scrollTo({top:scrollY+gallery.getBoundingClientRect().top+distance,behavior:'instant'})
})

const pictures = all('.grid button')
let index = 0, startX
function showImage(i){
  index = (i+pictures.length)%pictures.length
  const item = pictures[index], img = item.querySelector('img')
  $('#full').src = img.src
  $('#full').alt = img.alt
  $('#caption').textContent = item.querySelector('b').textContent+' / '+'Alok Yadav'
  if(enabled) $('#full').animate([{opacity:.3,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],250)
}
all('[data-image]').forEach(el => el.onclick = () => {
  viewer.showModal()
  showImage(pictures.findIndex(p => p.dataset.image === el.dataset.image))
})
$('#next').onclick = () => showImage(index+1)
$('#prev').onclick = () => showImage(index-1)
viewer.onkeydown = e => {
  if(e.key==='ArrowLeft') showImage(index-1)
  if(e.key==='ArrowRight') showImage(index+1)
}
viewer.ontouchstart = e => startX=e.touches[0].clientX
viewer.ontouchend = e => {
  const dx = e.changedTouches[0].clientX-startX
  if(Math.abs(dx)>55) showImage(index-Math.sign(dx))
}

// Use Spotify's player and leave playback permissions to the listener's browser.
const player=$('#player'), sound=$('#sound'), trackID='5GbVzc6Ex5LYlLJqzRQhuy'
let controller=null, started=false, playing=false
function panel(open){
  player.hidden=!open
  sound.setAttribute('aria-expanded',open)
  sound.classList.toggle('docked',!open && playing)
}
function fallback(){
  if(!$('#embed') || controller)return
  const frame=document.createElement('iframe')
  frame.title='Mystery of Love by Sufjan Stevens'
  frame.src='https://open.spotify.com/embed/track/'+trackID+'?theme=0'
  frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture'
  $('#embed').replaceWith(frame)
}
function setupSong(){
  window.onSpotifyIframeApiReady=api=>{
    if(!$('#embed'))return
    api.createController($('#embed'),{uri:'spotify:track:'+trackID,theme:'dark',width:'100%',height:152},c=>{
      controller=c
      c.addListener('ready',()=>{if(!player.hidden)c.play()})
      c.addListener('playback_update',event=>{
        playing=!event.data.isPaused
        sound.classList.toggle('playing',playing)
        sound.classList.toggle('docked',playing && player.hidden)
        $('#soundText').textContent=playing?'Now playing':'Mystery of Love'
      })
    })
  }
  const script=document.createElement('script')
  script.src='https://open.spotify.com/embed/iframe-api/v1'
  script.onerror=fallback
  document.head.append(script)
  setTimeout(fallback,5000)
}
sound.onclick=()=>{
  panel(player.hidden)
  if(!started){started=true;setupSong()}
  else if(!player.hidden && controller && !playing)controller.resume()
}
$('#hideSong').onclick=()=>{panel(false);sound.focus({preventScroll:true})}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !player.hidden)panel(false)
})

const canvas = $('#dots'), ctx = canvas.getContext('2d')
const words=['ALOK','YADAV','CSE'], pointer = {x:-1000,y:-1000}
let points=[],word=0,frame=0,width,height,spacing
function draw(){
  frame=0
  ctx.clearRect(0,0,width,height)
  ctx.fillStyle='#eeeeee'
  let running=false
  const radius=width*.13
  ctx.beginPath()
  for(const p of points){
    const dx=p.x-pointer.x,dy=p.y-pointer.y,d=Math.hypot(dx,dy)
    const force=Math.max(0,radius-d)*.74/(d||1)
    const x=p.x+dx*force,y=p.y+dy*force
    p.a+=(x-p.a)*(!enabled?1:.21)
    p.b+=(y-p.b)*(!enabled?1:.21)
    if(Math.abs(p.a-x)+Math.abs(p.b-y)>.1) running=true
    ctx.moveTo(p.a+spacing*.38,p.b)
    ctx.arc(p.a,p.b,spacing*.38,0,2*Math.PI)
  }
  ctx.fill()
  if(running) frame=requestAnimationFrame(draw)
}
function refresh(){if(!frame) frame=requestAnimationFrame(draw)}
function layout(){
  width=canvas.clientWidth
  height=canvas.clientHeight
  const ratio=Math.min(devicePixelRatio,2)
  canvas.width=width*ratio
  canvas.height=height*ratio
  ctx.scale(ratio,ratio)
  const mask=document.createElement('canvas')
  mask.width=width
  mask.height=height
  const c=mask.getContext('2d',{willReadFrequently:true})
  c.font=height+'px Anton'
  const label=words[word], metrics=c.measureText(label)
  c.translate(width/2,height/2)
  c.transform(width*.88/metrics.width,0,-.145,1,0,0)
  c.textAlign='center'
  c.fillText(label,0,(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2)
  const data=c.getImageData(0,0,width,height).data
  const next=[]
  spacing=Math.max(4,Math.round(width/150))
  for(let y=0;y<height;y+=spacing) for(let x=0;x<width;x+=spacing){
    if(data[(y*width+x)*4+3]>100){
      const old=points[next.length]
      next.push({x,y,a:old?.a??x,b:old?.b??y})
    }
  }
  points=next
  canvas.setAttribute('aria-label','Interactive dots spelling '+label)
  refresh()
}
$('#switch').onclick=()=>{word=(word+1)%words.length;layout()}
canvas.onpointermove=canvas.onpointerdown=e=>{
  pointer.x=e.offsetX
  pointer.y=e.offsetY
  refresh()
}
canvas.onpointerleave=canvas.onpointercancel=canvas.onpointerup=()=>{
  pointer.x=pointer.y=-1000
  refresh()
}
document.fonts.ready.then(()=>new ResizeObserver(layout).observe(canvas))