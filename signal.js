// Scroll-driven illustration. Curves and phoneme timings are synthetic.
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const canvas=$('canvas'), ctx=canvas.getContext('2d')
const tracks=all('.traces span'), phones=all('.phones span'), words=all('.words span')
const captions=all('.story .copy'), sections=all('section')
const palette=getComputedStyle(document.documentElement)
const accent=palette.getPropertyValue('--accent').trim()
const muted=palette.getPropertyValue('--muted').trim()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const {sin,cos,PI}=Math
const smooth=(a,b,x)=>{const f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)}
const mix=(a,b,t)=>a+(b-a)*t
const spots=[.085,.215,.417,.547,.751,.881]
const heights=[.67,.47,.55,.94,.48,.8]
let stops=[],w,h,dirty=true,points=[]
const tour=$('.tour'),day=$('.day'),notes=$('#notes')
let sensorEnd=0,sceneStart=0,sceneEnd=0
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight
 const d=Math.min(2,devicePixelRatio)
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 ctx.setTransform(d,0,0,d,0,0)
 stops=sections.map(el=>el.getBoundingClientRect().top+scrollY)
 sensorEnd=tour.offsetHeight-$('.hero').offsetHeight
 stops[0]=sensorEnd
 sceneStart=notes.offsetTop
 sceneEnd=notes.offsetHeight-day.offsetHeight
 for(const node of [$('.hero'),day]){
  node.style.top=Math.min(0,innerHeight-node.offsetHeight)+'px'
 }
 stops.push($('main').offsetHeight-$('.story').offsetHeight)
 const length=Math.max(660,Math.ceil(w*1.5))
 points=[...new Set([...spots,...Array.from({length},(_,i)=>i/(length-1))])].sort((a,b)=>a-b).map(x=>{
  let energy=0
  for(let n=0;n<6;n++)energy+=heights[n]*Math.exp(-(((x-spots[n])/.042)**2))
  return {x,energy,phase:x*2*PI,marker:spots.includes(x)}
 })
 dirty=true
}
function draw(ms){
 const time=reduced.matches?0:ms*.002
 const t=scrollY
 sensors.update(t/sensorEnd)
 situations.update((t-sceneStart)/sceneEnd)
 const stage=[0,1,2,3].reduce((v,n)=>v+smooth(stops[n],stops[n+1],t),0)
 const progress=Math.max(0,Math.min(1,(t-stops[4])/(stops[5]-stops[4])))
 const reveal=reduced.matches?Number(stage>.5):smooth(.22,.74,stage)
 $('.glasses').style.opacity=1-reveal
 $('.diagram').style.opacity=reveal
 $(".glasses").inert=reveal>.5
 if(!reveal)return
 const open=smooth(.12,.82,stage)
 const sync=smooth(3.42,3.96,stage)
 const fuse=smooth(.048,.208,progress)
 const spread=open*(1-fuse)
 const grouped=smooth(.59,.72,progress)
 const end=smooth(.9,.99,progress)
 const baseline=[.215,.54,.865]
 const read=spots.map((_,i)=>smooth(.255+i*.049,.345+i*.049,progress))
 const decode=words.map((_,i)=>smooth(.695+i*.078,.785+i*.078,progress))
 ctx.clearRect(0,0,w,h)
 // Anchor the six events to the same horizontal time axis before merging.
 const offsets=[-.049,.03,.074]
 const guides=smooth(3.3,3.82,stage)*(1-smooth(.095,.19,progress))
 if(guides>0){
  ctx.save()
  ctx.strokeStyle=accent
  ctx.fillStyle=accent
  ctx.lineWidth=1
  ctx.setLineDash([3,5])
  for(const spot of spots){
   ctx.globalAlpha=.36*guides
   ctx.beginPath()
   ctx.moveTo(spot*w,mix(.5,.215,spread)*h)
   ctx.lineTo(spot*w,mix(.5,.865,spread)*h)
   ctx.stroke()
  }
  ctx.restore()
 }
 for(let i=2;i>=0;i--){
  const focus=1-smooth(.1,.91,Math.abs(stage-1-i))
  const allVisible=smooth(3.08,3.95,stage)
  const active=focus*open*(1-allVisible)
  const strength=1-.24*open*(1-allVisible)*(1-focus)
  const offset=offsets[i]*(1-sync)
  const y=mix(.5,baseline[i],spread)
  const label=tracks[i]
  const color='color-mix(in srgb, '+accent+' '+Math.round((active+fuse)*100)+'%, '+muted+')'
  label.style.color=color
  label.style.transformOrigin='left center'
  label.style.transform='scale('+(1+.18*active)+')'
  label.style.fontWeight=active>.5?'600':'500'
  label.style.top=(baseline[i]-.183)*100+'%'
  label.style.opacity=smooth(.45,.95,open)*(1-smooth(0,.12,progress))
  if(i&&fuse>=1)continue
  ctx.beginPath()
  const markers=[]
  const phaseShift=sin(time)*(1-sync)
  for(const {x,energy,phase:a,marker} of points){
   const shift=offset*sin(PI*x)
   const u=sin(32*a-phaseShift)*(.07+.92*energy)
   const v=(sin(13*a+phaseShift*.7)+.39*sin(43*a-phaseShift)+.19*cos(65*a))*(.06+.5*energy)
   const m=(.32*sin(3*a+phaseShift*.45)+.17*cos(7*a-phaseShift*.4)+.65*energy-.18)
   const combined=.82*u+.28*v+.16*m
   const local=i===0?u:i===1?v:m
   const hero=i===0?u:i===1 ? .56*v : .36*m
   const val=mix(mix(hero,local,open),combined,fuse)
   let amp=mix(.34,.104,open)+.183*fuse+.039*active-.023*open*(1-focus)*(1-allVisible)
   if(progress>.245){
    const n=Math.min(5,Math.floor(x*6))
    amp*=1-read[n]
   }
   const px=(x+shift)*w,py=(y+val*amp)*h
   ctx.lineTo(px,py)
   if(marker&&guides>0)markers.push([px,py])
  }
  ctx.strokeStyle=color
  ctx.lineWidth=1.45+.7*active+.35*fuse
  ctx.globalAlpha=strength*(i?1-smooth(.82,1,fuse):1)*(1-read[5])
  ctx.stroke()
  if(guides>0){
   ctx.fillStyle=accent
   ctx.globalAlpha=guides
   for(const [px,py] of markers){
    ctx.beginPath()
    ctx.arc(px,py,w<450?2.6:3.6,0,2*PI)
    ctx.fill()
   }
  }
 }
 ctx.globalAlpha=1
 const cleared=read.reduce((a,b)=>a+b,0)/6
 ctx.clearRect(0,0,w*cleared,h)
 const gap= Math.min(w*.034,28)
 const widths=words.map(el=>el.offsetWidth)
 let start=(w-widths.reduce((a,b)=>a+b,0)-gap*2)/2
 words.forEach((el,k)=>{
  const target=start+widths[k]/2
  const middle=(spots[2*k]+spots[2*k+1])/2*w
  const amount=decode[k]
  const position=mix(middle,target,end)
  el.style.left=position+'px'
  el.style.transform='translate(-50%,-50%) scale('+mix(.68,1,amount)+')'
  el.style.opacity=smooth(.45,1,amount)
  for(let n=2*k;n<2*k+2;n++){
   const p=phones[n]
   p.style.left=mix(spots[n]*w,middle,(.25*grouped+.75*amount))+'px'
   p.style.opacity=smooth(.55,1,read[n])*(1-smooth(0,.47,amount))
   p.style.transform='translate(-50%,-50%) scale('+mix(.55,1,read[n])+')'
  }
  start+=widths[k]+gap
 })
 const a=smooth(.218,.29,progress),b=smooth(.668,.74,progress)
 ;[1-smooth(0,.50,a),smooth(.50,1,a)*(1-smooth(0,.5,b)),smooth(.5,1,b)].forEach((strength,i)=>{
  captions[i].style.opacity=strength
  captions[i].style.transform='translateY('+((1-strength)*12)+'px)'
  captions[i].inert=strength<.5
  captions[i].style.pointerEvents=strength>.5?'auto':'none'
 })
}
let last=-100
function tick(t){
 if(dirty||(!reduced.matches&&t-last>=33&&scrollY>sensorEnd&&scrollY<stops[4])){draw(t);last=t;dirty=false}
 requestAnimationFrame(tick)
}
new ResizeObserver(resize).observe(document.body)
addEventListener('resize',resize)
addEventListener('scroll',()=>dirty=true,{passive:true})
reduced.addEventListener('change',resize)


// Scrolling is the source of truth. Buttons jump to the same scroll stops.
function choices(selector,position,select){
 const buttons=all(selector+' button')
 let active=-1
 buttons.forEach((button,i)=>button.onclick=()=>{
  const fraction=i/(buttons.length-1)
  window.scrollTo({top:position(fraction),behavior:'instant'})
 })
 return {update(fraction){
  const index=Math.round(Math.max(0,Math.min(1,fraction))*(buttons.length-1))
  if(index===active)return
  active=index
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
  select(index)
 }}
}
const sensors=choices('.key',f=>f*sensorEnd,index=>{
 all('.markers g').forEach((g,i)=>g.classList.toggle('selected',i===index))
 $('.location').textContent=['Lower rims · Lip and jaw movement','Nose pads · Tiny vibrations','Temple arm · Head motion'][index]
})
const scenes=[
 ['Voice','Both hands full.','While you pour your coffee, say the idea you want to remember.','Personal note','Open the talk with the story about the missed train.',[3,7,13,8,18,22,12,6,13,8,3]],
 ['Silent','Talk to AI.','Give your coding agent a task without interrupting the people around you.','AI prompt','Find out why the login button freezes and add a test for it.',[1,1,1,1,1,1,1,1,1,1,1]],
 ['Whisper','Keep your place.','Whisper a reminder without looking up from the page.','Reminder','Find the paper cited on page 42 when I get home.',[2,4,6,3,7,9,5,2,6,4,2]],
 ['Silent','A reply only they see.','Mouth a message, even with someone sitting right beside you.','Message to Sam','I got the offer. Let’s celebrate tonight.',[1,1,1,1,1,1,1,1,1,1,1]]
]
const situations=choices('.places',f=>sceneStart+f*sceneEnd,index=>{
 const [mode,title,body,app,quote,bars]=scenes[index]
 $('.mode span').textContent=mode
 $('.mode svg').innerHTML=bars.map((h,i)=>'<path d="M'+(4+i*4)+' '+(12-h/2)+'v'+h+'"/>').join('')
 $('.scene h3').textContent=title
 $('.scene p').textContent=body
 $('.sample span').textContent=app
 $('blockquote').textContent='“'+quote+'”'
 if(!reduced.matches) $('.scene').animate([{opacity:.42,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:300})
})

resize();requestAnimationFrame(tick)
