// Bicamada projetada por profundidade. O desenho é esquemático e não representa densidades.
const palette={n:['#a2fdff','#11d9ff','#045391','#031944'],k:['#fffbb0','#ffcb2f','#d55b06','#6b1e18'],w:['#d6faff','#52b6ff','#285acb','#091b4c'],g:['#daffcf','#59f5aa','#00835c','#023748'],p:['#fff2ff','#eea2ff','#9241e8','#351971'],a:['#fff','#fe9774','#e33f62','#511539'],o:['#fff','#ff7d91','#aa2b5c','#4f174d'],c:['#fff','#c2d0df','#637890','#1d3345'],b:['#a7edff','#319fc9','#16549f','#042052'],t:['#d4ffff','#2de1ec','#096e92','#043765']}
let frame,started=performance.now()
const texture=new Map()
function sprite(type,label=''){
  const key=type+label
  if(texture.has(key))return texture.get(key)
  let size=label?320:90
  let surface=document.createElement('canvas');surface.width=surface.height=size
  let ctx=surface.getContext('2d')
  ctx.scale(size/200,size/200)
  let cols=palette[type],g=ctx.createRadialGradient(68,51,0,92,86,112)
  cols.forEach((c,i)=>g.addColorStop([0,.42,.84,1][i],c))
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(100,100,96,0,Math.PI*2);ctx.fill()
  ctx.strokeStyle=cols[1];ctx.lineWidth=2.5;ctx.stroke()
  ctx.beginPath();ctx.ellipse(76,37,40,15,-.42,0,7);ctx.fillStyle='#ffffff65';ctx.fill()
  ctx.lineCap='round';ctx.beginPath();ctx.arc(100,100,86,.45,1.86);ctx.strokeStyle=cols[1]+'af';ctx.lineWidth=4;ctx.stroke()
  if(label){
    ctx.fillStyle='#031733';ctx.font='900 '+(label.length>4?40:label.length>2?77:86)+'px Arial'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,99,105,163)
  }
  texture.set(key,surface);return surface
}
export function paint(el,tracks=[]){
  cancelAnimationFrame(frame)
  if(!el)return
  const ctx=el.getContext('2d'),hero=el.id==='cover',still=matchMedia('(prefers-reduced-motion:reduce)').matches
  let last=-200
  const t0=performance.now()
  function render(ms){
    if(!el.isConnected)return
    if(!still)frame=requestAnimationFrame(render)
    if(ms-last<36)return
    last=ms
    const w=el.clientWidth,h=el.clientHeight,ratio=Math.min(devicePixelRatio,2)
    if(!w||!h)return
    if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){el.width=Math.round(w*ratio);el.height=Math.round(h*ratio)}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h)
    let time=still?0:(ms-started)/1000
    function orb(x,y,r,type,label){
      if(label){ctx.shadowBlur=r*.7;ctx.shadowColor=palette[type][1]+'99'}
      ctx.drawImage(sprite(type,label),x-r,y-r,r*2,r*2)
      ctx.shadowBlur=0
    }
    if(hero){
      const s=Math.min(w/640,h/370)
      for(let i=1;i<120;i++){
        let x=(w*((i*7.727)%1)+time*(i%5+2)*2)%w,y=h*((i*13.8312)%1)+Math.cos(i+time)*5
        ctx.globalAlpha=(i%7+2)/13
        if(i%5===0)orb(x,y,(3+i%11)*s,i%3?'b':'k')
        else {ctx.fillStyle=i%4?'#76efff':'#ffdc69';ctx.beginPath();ctx.arc(x,y,(1+i%3)*s*.55,0,7);ctx.fill()}
      }
      ctx.globalAlpha=1
      const path=(x,z)=>h*.51+Math.sin(x/w*5.2-1.15+time*.19)*h*.143-h*.39*(x/w-.5)+z*h*.041
      for(let j=-5;j<=2;j++){
        let step=(21+j*1.55)*s,r=step*.55
        ctx.globalAlpha=.98+j*.108
        for(let i=-1;i<=w/step+1;i++){
          let x=(i+.45*(j%2))*step,y=path(x,j),dy=(path(x+1,j)-y),k=3.15*r/Math.hypot(1,dy)
          for(let a of [1,-1]){
            let tx=x-a*k*dy,ty=y+a*k
            ctx.lineWidth=r*.38;ctx.strokeStyle=a===1?'#168bbe':'#36cfe4'
            for(let m of [-1,1]){
              ctx.beginPath();ctx.moveTo(tx+m*r*.29,ty);ctx.lineTo((tx+x)/2+m*r*.32+r*.22,(ty+y)/2)
              ctx.lineTo(x+m*r*.32,y+a*r*.26);ctx.stroke()
            }
            orb(tx,ty,r,a===1?'b':'t')
          }
        }
      }
      ctx.globalAlpha=1
      for(const [px,py,r,t,str] of [[.25,.19,48,'n','Na⁺'],[.76,.72,56,'k','K⁺'],[.53,.85,27,'n','Na⁺'],[.57,.23,26,'k','K⁺']]){
        let x=w*px+6*s*Math.sin(time*.5+r),y=h*py+10*s*Math.cos(time*.84+r)
        let g=ctx.createLinearGradient(x-170*s,y,x,y);g.addColorStop(0,'#00000000');g.addColorStop(1,palette[t][1])
        for(let i=-2;i<=2;i++){
          ctx.strokeStyle=g;ctx.lineWidth=(i%2?1.5:3)*s;ctx.beginPath();ctx.moveTo(x-(150+i*11)*s,y+(30+i*9)*s);ctx.lineTo(x,y+i*7*s);ctx.stroke()
        }
        orb(x,y,r*s,t,str)
      }
      return
    }
    const mid=w/2,gap=Math.min(w*.13,88),r=Math.min(w*.017,h*.055,11),z=Math.min(h*.20,37)
    for(let y=-r;y<h+r;y+=r*1.92){
      if(Math.abs(y-h/2)<z+r)continue
      for(let a of [-1,1]){
        let x=mid+a*gap*.42+Math.sin(y/29+time)*r*.33
        ctx.lineWidth=r*.39;ctx.strokeStyle='#247d9f'
        for(let side of [-1,1]){ctx.beginPath();ctx.moveTo(x,y+side*r*.35);ctx.lineTo((x+mid)/2,y+r*.3+side*r*.35);ctx.lineTo(mid+a*2,y+side*r*.35);ctx.stroke()}
        orb(x,y,r,a===1?'b':'t')
      }
    }
    for(let a of [-1,1]){
      let g=ctx.createLinearGradient(mid-gap*.75,0,mid+gap*.75,0)
      ;['#1754a0','#79deff','#1cb1d8','#194899'].forEach((c,i)=>g.addColorStop(i/3,c))
      ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(mid-gap*.73,h/2+a*z-r*.9,gap*1.46,r*1.85,r);ctx.fill()
    }
    const index=Number(el.dataset.round),flip=Number(el.dataset.flip)
    // O estado da via é textual e também visível. Pontos do fundo só indicam abundância relativa.
    if([3,14].includes(index)){
      ctx.strokeStyle='#ff9c7b';ctx.lineCap='round';ctx.lineWidth=r
      ctx.beginPath();ctx.moveTo(mid,h/2-z);ctx.lineTo(mid,h/2+z);ctx.stroke()
      ctx.strokeStyle='#ffe3ba';ctx.lineWidth=r*.42
      for(let a of [-1,1]){ctx.beginPath();ctx.moveTo(mid+r*1.2*a,h/2-r*1.2);ctx.lineTo(mid-r*1.2*a,h/2+r*1.2);ctx.stroke()}
    }
    if(!tracks.length){
      const types=[['k','n'],['p','p'],['k','n'],['k','n'],['k','n'],['p','p'],['g','n'],['k','n'],['g','g'],['p','p'],['k','n'],['p','p'],['o','o'],['c','c'],['k','n'],['k','n'],['g','g'],['p','p'],['a','a'],['k','n']][index]
      const abundance={1:1,5:0,8:1,9:0,11:0,12:1,13:0,16:0,17:1,18:1}
      for(let a of [0,1]){
        const side=flip^a,major=types[side],many=abundance[index]===undefined||side===abundance[index]
        const n=many?9:4
        for(let i=0;i<n;i++){
          const x=w*(a*.5+.06+((i*29)%9)/26)+Math.cos(time+i)*r*.4
          const y=h*(.528+.085*Math.sin(i*38.1+a))+(h<165?2:6)*Math.cos(time*.53+i)
          const alt=i%4===1&&abundance[index]===undefined
          ctx.globalAlpha=.66+i%3*.15
          orb(x,y,(.44+.25*(i%3))*r,alt?types[1-side]:major)
        }
      }
      ctx.globalAlpha=1
    }
    tracks.forEach(({from,to,type,label},i)=>{
      const d=from===to?0:to?1:-1
      let f=still?1:Math.min(1,((ms-t0)%3200)/1650)
      f=f*f*(3-2*f)
      const x=w*(from?.76:.24)+w*.52*d*f
      let y=h/2+(i-(tracks.length-1)/2)*Math.min(z*1.14,40)
      if(d){
        ctx.strokeStyle=palette[type][1];ctx.lineWidth=3
        ctx.beginPath();ctx.moveTo(mid-.15*w*d,y);ctx.lineTo(mid+.15*w*d,y)
        ctx.lineTo(mid+.15*w*d-9*d,y-6);ctx.moveTo(mid+.15*w*d,y);ctx.lineTo(mid+.15*w*d-9*d,y+6);ctx.stroke()
      }
      orb(x,y,Math.min(z*(tracks.length>1?.53:.72),w*.059,h<166?16:40),type,label)
    })
  }
  render(performance.now())
  if(still)frame=requestAnimationFrame(m=>{last=-200;render(m)})
}
