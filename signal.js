const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function fit(canvas){
  const density=Math.min(window.devicePixelRatio||1,2)
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(canvas.width!==Math.round(w*density)||canvas.height!==Math.round(h*density)){
    canvas.width=Math.round(w*density)
    canvas.height=Math.round(h*density)
  }
  const ctx=canvas.getContext('2d')
  ctx.setTransform(density,0,0,density,0,0)
  ctx.clearRect(0,0,w,h)
  return {ctx,w,h}
}
const tide=document.querySelector('canvas')
let active=true,last=-100
// Illustrative pulse envelopes for the landing page.
function envelope(peaks){
 return Array.from({length:160},(_,i)=>{
  const x=i/159
  const y=peaks.reduce((v,[center,width,height])=>v+height*Math.exp(-.5*((x-center)/width)**2),0)
  return Math.min(100,2+1.3*Math.sin(47*x)+y*(1+.035*Math.sin(121*x)+.019*Math.cos(243*x)))
 })
}
const traces=[
 envelope([[.21,.065,16],[.26,.023,55],[.31,.03,24],[.4,.025,35],[.445,.026,77],[.53,.046,37],[.67,.05,30],[.81,.025,9]]),
 envelope([[.31,.05,29],[.435,.032,91],[.51,.044,25],[.605,.025,91],[.71,.046,85],[.78,.025,47]]),
 envelope([[.27,.038,42],[.403,.039,96],[.52,.05,33],[.66,.027,37],[.75,.039,72]])
]
function sample(values,x){
 const at=Math.min(1,Math.max(0,x))*(values.length-1)
 const i=Math.floor(at),f=at-i
 return (values[i]*(1-f)+values[Math.min(i+1,values.length-1)]*f)/100
}
function sea(t){
 const {ctx:c,w,h}=fit(tide)
 c.globalCompositeOperation='lighter'
 for(let j=0;j<68;j++){
  const u=j/67
  const phase=(t*.16+u*.64)%3, k=Math.floor(phase)
  const mix=.5-.5*Math.cos(Math.PI*(phase-k))
  c.beginPath()
  for(let i=0;i<=360;i++){
   const x=i/360
   const pos=x+(u-.5)*.105+.014*Math.sin(.55*t+5*x+3*u)
   const echo=sample(traces[k],pos)*(1-mix)+sample(traces[(k+1)%3],pos)*mix
   const baseline=.72-.12*u+.019*Math.sin(11*x+t*.45+4*u)
   const y=baseline-echo*(.18+.34*u)
   c.lineTo(w*x,h*y)
  }
  c.lineWidth=j===67?1.3:.8
  c.strokeStyle='rgba('+Math.round(36+96*u)+','+Math.round(99+96*u)+',255,'+(j===67?.85:.065+.27*u*u)+')'
  c.stroke()
 }
 c.globalCompositeOperation='source-over'
}
function tick(t){
 if(active&&!reduced.matches&&t-last>40){sea(t/1000);last=t}
 requestAnimationFrame(tick)
}
new IntersectionObserver(e=>active=e[0].isIntersecting).observe(tide)

new ResizeObserver(()=>sea(performance.now()/1000)).observe(tide)
sea(0);requestAnimationFrame(tick)
