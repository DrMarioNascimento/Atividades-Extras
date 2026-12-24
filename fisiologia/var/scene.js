// Malha de um icosaedro truncado, com projeção em perspectiva.
const phi=(1+Math.sqrt(5))/2,pts=[],faces=[]
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i])
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const norm=a=>a.map(x=>x/Math.hypot(...a))
for(const a of [-1,1])for(const b of [-phi,phi])pts.push([0,a,b],[b,0,a],[a,b,0])
const near=a=>pts.filter(p=>Math.abs(Math.hypot(...sub(a,p))-2)<.001)
const cut=(a,b)=>norm(a.map((x,i)=>2*x+b[i]))
for(const a of pts){
 const adj=near(a),u=norm(cross(a,adj[0])),v=norm(cross(a,u))
 const angle=p=>Math.atan2(dot(p,u),dot(p,v))
 adj.sort((a,b)=>angle(a)-angle(b))
 faces.push(adj.map(b=>cut(a,b)))
 adj.forEach((b,i)=>{
  const c=adj[(i+1)%5]
  if(pts.indexOf(a)<Math.min(pts.indexOf(b),pts.indexOf(c)))faces.push([cut(a,b),cut(b,a),cut(b,c),cut(c,b),cut(c,a),cut(a,c)])
 })
}
function rotate([x,y,z],t){
 let a=x*Math.cos(t)+z*Math.sin(t),b=z*Math.cos(t)-x*Math.sin(t)
 return [a,.94*y-.341*b,.341*y+.94*b]
}
function sphere(g,x,y,r,color){
 let fill=g.createRadialGradient(x-r*.4,y-r*.5,0,x,y,r)
 fill.addColorStop(0,'white');fill.addColorStop(.3,color);fill.addColorStop(1,'#081934')
 g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,7);g.fill()
}
function ball(g,t){
 g.shadowBlur=15;g.shadowColor='#061328';sphere(g,0,0,86,'#eefaff');g.shadowBlur=0
 const mesh=faces.map(f=>{const p=f.map(v=>rotate(v,t)),n=norm(p.reduce((a,b)=>a.map((x,i)=>x+b[i]),[0,0,0]));return {p,n}})
 for(const {p,n} of mesh.sort((a,b)=>a.n[2]-b.n[2])){
 const d=dot(n,[-.45,-.55,.7])
 g.beginPath()
 p.forEach(([x,y,z])=>g.lineTo(x*424/(5-z),y*424/(5-z)))
 g.closePath();g.fillStyle=p.length===5?'hsl(212 60% '+(12+10*d)+'%)':'hsl(201 48% '+(72+26*d)+'%)'
 g.fill();g.lineWidth=1.2;g.strokeStyle='#1b364b';g.stroke()
 }
 const gloss=g.createRadialGradient(-29,-49,3,-29,-49,60)
 gloss.addColorStop(0,'#ffffff66');gloss.addColorStop(1,'#ffffff00');g.fillStyle=gloss;g.beginPath();g.arc(0,0,82,0,7);g.fill()
}
// Sarcômero contraindo: a actina desliza, os discos Z se aproximam e nenhum filamento muda de comprimento.
function rod(g,x,y,w,r,color){
 const fill=g.createLinearGradient(0,y-r,0,y+r)
 fill.addColorStop(0,'#fff');fill.addColorStop(.35,color);fill.addColorStop(1,'#22102c')
 g.fillStyle=fill;g.beginPath();g.roundRect(x,y-r,w,2*r,r);g.fill()
}
function sarcomere(g,t){
 const z=80-17*(1-Math.cos(t*1.7))/2,actin=50
 for(const y of [-42,-14,14,42]){rod(g,-z,y,actin,3.6,'#ffc27a');rod(g,z-actin,y,actin,3.6,'#ffc27a')}
 for(const y of [-28,0,28]){
  for(let i=0;i<4;i++)for(const s of [-1,1])for(const v of [-1,1])sphere(g,s*(15+8*i),y+v*7.5,3.4,'#ff8fb0')
  rod(g,-44,y,88,6,'#e0567f')
 }
 for(const s of [-1,1]){
  const fill=g.createLinearGradient(s*z-6,0,s*z+6,0)
  fill.addColorStop(0,'#eafcff');fill.addColorStop(.45,'#8fc6ff');fill.addColorStop(1,'#1d3c72')
  g.fillStyle=fill;g.beginPath();g.roundRect(s*z-5,-58,10,116,5);g.fill()
 }
}
function model(g,t,heart){
 if(heart){
  g.rotate(-.23)
  const grad=g.createLinearGradient(0,-47,0,47)
  ;['#812747','#ff9b9f','#bf234d','#460f33'].forEach((c,i)=>grad.addColorStop(i/3,c))
  g.fillStyle=grad;g.beginPath();g.ellipse(-67,0,21,47,0,0,7);g.fill();g.fillRect(-67,-47,134,94)
  for(const [r,col] of [[47,'#ffb7aa'],[40,'#eb5673'],[34,'#571133']]){
   g.beginPath();g.ellipse(67,0,r*.48,r,0,0,7);g.fillStyle=col;g.fill()
  }
  for(let i=0;i<4;i++){
   let x=(t*33+40*i)%160-80
   g.save();g.translate(x,Math.sin(t+i)*13);g.rotate(i+t*.25);g.scale(1,.62);sphere(g,0,0,14,'#ff5362');g.restore()
  }
 }else{
  g.strokeStyle='#94d6d9';g.lineWidth=18;g.lineCap='round';g.beginPath();g.moveTo(-44,-79);g.lineTo(-7,-21);g.lineTo(48,-26);g.moveTo(-7,-21);g.lineTo(-41,22);g.stroke()
  const arr=pts.map(p=>rotate(p,t*.3)).sort((a,b)=>a[2]-b[2])
  for(const [x,y,z] of arr)sphere(g,x*31,y*29+10,26+z*3+Math.sin(t*1.6)*2,'#6fdcdb')
 }
}
let active
export function animate(){
 cancelAnimationFrame(active)
 const el=document.querySelector('canvas.mesh');if(!el)return
 const g=el.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches
 function draw(ms){
  if(!el.isConnected)return
  g.setTransform(2,0,0,2,200,200);g.clearRect(-100,-100,200,200);g.save()
  if(el.dataset.kind==='ball')ball(g,ms/2000);else if(document.body.dataset.unit==='2')sarcomere(g,ms/1000)
  else model(g,ms/1000,document.body.dataset.unit==='4')
  g.restore()
  if(!still)active=requestAnimationFrame(draw)
 }
 draw(performance.now())
}
