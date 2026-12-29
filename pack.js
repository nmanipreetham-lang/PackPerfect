const $=id=>document.getElementById(id), put=(id,t)=>$(id).textContent=t
const icons={camera:'M3 6h5l2-3h4l2 3h5v14H3z M16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',plus:'M12 4v16M4 12h16',play:'M6 3l14 9-14 9z',help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.3',print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6Z',reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',right:'M20 5v6h-6M20 11C16 4 3 7 3 13s12 8 16 3',left:'M4 5v6h6M4 11c4-7 17-4 17 2S9 21 5 16',edit:'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4'}
const icon=i=>'<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)))
const rgb=['#ff8957','#68b6ed','#a7cd72','#b29af1','#f4cb59','#62cabb','#ee94bc','#d9a069']
const color=i=>rgb[i%rgb.length]
const dims=(v)=>['Length','Width','Height'].map((s,i)=>'<label>'+s+'<input type=number step=0.1 min=0.1 max=500 required value="'+(v[i]||'')+'" placeholder="cm"></label>').join('')
const read=id=>Array.from($(id).querySelectorAll('input'),i=>+i.value)
$('box').innerHTML=dims([60,40,36])
let items=[['Shoe box',36,22,14],['Camera kit',24,22,19],['Book set',32,18,22],['Headphones',25,18,16],['Gift box',26,20,12]].map(([name,...d],i)=>({name,d,q:1,pad:0,fragile:i===4,noStack:false,lock:false}))
let idx,placed=[],missing=[],bin,mode=0,timer
function edit(i=-1){
 stop();idx=i
 const v=items[i]||{name:'',d:[],q:1,pad:0}
 put('editTitle',i<0?'Add item':'Edit item')
 $('itemName').value=v.name;$('itemDims').innerHTML=dims(v.d)
 $('quantity').value=v.q;$('padding').value=v.pad
 for(const k of ['fragile','noStack','lock'])$(k).checked=!!v[k]
 $('remove').hidden=i<0;$('editor').showModal()
}
function removeItem(){items.splice(idx,1);$('editor').close();plan()}
const total=()=>items.reduce((s,v)=>s+v.q,0)
$('editorForm').onsubmit=e=>{
 e.preventDefault()
 const v={name:$('itemName').value.trim(),d:read('itemDims'),q:+$('quantity').value,pad:+$('padding').value}
 if(total()-(items[idx]?.q||0)+v.q>40)return alert('Use at most 40 pieces in one plan.')
 for(const k of ['fragile','noStack','lock'])v[k]=$(k).checked
 items[idx<0?items.length:idx]=v;$('editor').close();plan()
}
// All geometry uses integer millimetres to keep flush edges exact.
const vol=d=>d[0]*d[1]*d[2],format=d=>d.map(x=>x/10).join(' × ')
function legal(p,d,blocks){
 let support=0
 for(const b of blocks){
  const overlap=k=>Math.min(p[k]+d[k],b.p[k]+b.d[k])-Math.max(p[k],b.p[k])
  const w=overlap(0),h=overlap(1)
  if(w<=0||h<=0)continue
  if(overlap(2)>0)return false
  const ceiling=b.p[2]+b.d[2]
  if((b.clear&&ceiling<=p[2])||(p[2]+d[2]<=b.p[2]&&p.clear))return false
  if(ceiling===p[2])support+=w*h
 }
 return p[2]===0||support===d[0]*d[1]
}
function trial(order,bin,swap){
 const blocks=[],miss=[]
 for(const a of order){
  const axes=bin.map((_,k)=>[...new Set([0,...blocks.map(b=>b.p[k]+b.d[k])])].sort((x,y)=>x-y))
  const [l,w,h]=a.d,variants=a.lock||l===w?[a.d]:[a.d,[w,l,h]]
  let found=false
  outer:for(const z of axes[2])for(const u of axes[swap?0:1])for(const v of axes[swap?1:0]){
   const p=swap?[u,v,z]:[v,u,z];p.clear=a.clear
   for(const d of variants){
    if(d.some((x,k)=>p[k]+x>bin[k])||!legal(p,d,blocks))continue
    blocks.push({...a,p,d,rotated:d!==a.d});found=true;break outer
   }
  }
  if(!found)miss.push(a)
 }
 return {blocks,miss,used:blocks.reduce((s,b)=>s+vol(b.d),0)}
}
function solve(all,bin){
 let best
 for(const score of [a=>0,a=>vol(a.d),a=>a.d[0]*a.d[1],a=>a.d[2],a=>-vol(a.d)]){
 const order=all.slice().sort((a,b)=>Number(a.clear)-Number(b.clear)||score(b)-score(a))
 for(const swap of [false,true]){
  const r=trial(order,bin,swap)
  if(!best||r.blocks.length>best.blocks.length||r.blocks.length===best.blocks.length&&r.used>best.used)best=r
  if(!best.miss.length)return best
 }}
 return best
}
let moves=[],gesture=null,heading=.69,tilt=.6,unit
function plan(){
 moves=[];gesture=null
 stop();const all=[];$('list').replaceChildren()
 items.forEach((v,i)=>{
  const b=document.createElement('button');b.className='item';b.onclick=()=>edit(i)
  b.innerHTML='<i style="background:'+color(i)+'">'+(i+1)+'</i><span><b></b><small></small></span>'+icon('edit')
  b.querySelector('b').textContent=v.name+(v.q>1?' × '+v.q:'')
  b.querySelector('small').textContent=v.d.join(' × ')+' cm'+(v.fragile?' · Fragile':v.noStack?' · Clear top':'')+(v.lock?' · Fixed':'')+(v.pad?' · +'+v.pad+' cm/side':'')
  $('list').append(b)
  for(let n=1;n<=v.q;n++)all.push({i,name:v.name+(v.q>1?' #'+n:''),d:v.d.map(x=>Math.round((x+2*v.pad)*10)),lock:v.lock,clear:v.fragile||v.noStack})
 })
 put('count',all.length)
 const invalid=$('box').querySelector(':invalid')
 bin=invalid?[600,400,360]:read('box').map(x=>Math.round(x*10))
 const result=solve(invalid?[]:all,bin)
 placed=result.blocks;missing=result.miss
 refreshPlan()
}
function refreshPlan(){
 const invalid=$('box').querySelector(':invalid'),pieceCount=placed.length+missing.length
 const used=placed.reduce((sum,b)=>sum+vol(b.d),0)
 const height=Math.max(0,...placed.map(b=>b.p[2]+b.d[2]))
 $('headroom').hidden=!!invalid||!!missing.length||!placed.length||height>=bin[2]
 put('headroom','This layout uses '+height/10+' cm of height including your padding. A box '+(bin[2]-height)/10+' cm shorter would save '+Number(((bin[2]-height)*bin[0]*bin[1]/1e6).toFixed(2))+' L of space. Allow extra room for closing.')
 const percent=100*used/vol(bin)
 put('usage',invalid?'—':+percent.toFixed(1)+'%');$('meter').style.width=percent+'%'
 put('packed',invalid?'—':placed.length+' / '+pieceCount)
 put('free',invalid?'—':+((vol(bin)-used)/1e6).toFixed(2)+' L')
 put('fit',invalid?'Check dimensions':!pieceCount?'Empty box':missing.length?missing.length+' unpacked':'✓  All items fit')
 $('fit').className=missing.length||invalid?'no':''
 $('warning').hidden=!invalid&&!missing.length
 put('warning',invalid?'Enter box dimensions between 0.1 and 500 cm, to one decimal place.':'No placement found for '+missing.map(v=>v.name).join(', ')+'. Try a larger box or adjust orientation. Keep protective padding.')
 $('slide').value=$('slide').max=placed.length;$('play').disabled=!placed.length
 $('order').replaceChildren(...placed.map(b=>{const li=document.createElement('li');li.textContent=instruction(b);return li}));draw()
}
function instruction(b){return b.name+(b.rotated?' · Turn 90°':'')+' · '+format(b.d)+' cm. Start '+b.p[0]/10+' cm from left, '+b.p[1]/10+' cm from front, '+b.p[2]/10+' cm above base.'+(b.clear?' Keep top clear.':'')}
function stop(){clearInterval(timer);timer=null;$('play').innerHTML=icon('play')+'Play steps'}
function move(n){stop();$('slide').value=+$('slide').value+n;draw()}
function togglePlay(){
 if(timer)return stop()
 mode=0;if(+$('slide').value===placed.length||!+$('slide').value)$('slide').value=1;draw();put('play','Pause')
 timer=setInterval(()=>{if(+$('slide').value>=placed.length)return stop();$('slide').value=+$('slide').value+1;draw()},2800)
}
function angle(n){
 stop();gesture=null;mode=n<0?0:n
 if(n<0){heading=.69;tilt=.6}
 if(mode===4)$('slide').value=placed.length
 draw()
}
function turn(n){heading+=n*Math.PI/2;mode=0;draw()}
function draw(){
 const step=+$('slide').value
 ;['iso','topview','front'].forEach((k,i)=>$(k).classList.toggle('on',i===0?mode<4:mode===i+3))
 put('instruction',step?'Step '+step+' of '+placed.length+' · '+instruction(placed[step-1]):placed.length?'Empty box · Press play to begin.':'No items placed yet.')
 const [L,W,H]=bin,flat=mode>=4
 const quadrant=flat?0:((Math.floor(heading/(Math.PI/2))%4)+4)%4
 const rot=quadrant%2,theta=heading-Math.floor(heading/(Math.PI/2))*Math.PI/2
 const A=rot?W:L,B=rot?L:W
 const ca=Math.cos(theta),sa=Math.sin(theta),st=Math.sin(tilt),ct=Math.cos(tilt)
 const project=([x,y,z])=>mode===4?[x,-y]:mode===5?[x,-z]:[ca*x+sa*y,st*(sa*x-ca*y)-ct*z]
 const width=flat?A:ca*A+sa*B,height=flat?(mode===4?B:H):st*(sa*A+ca*B)+ct*H
 $('moveMode').textContent=mode===4?'Back to 3D':'Move items'
 $('undo').disabled=!moves.length
 $('view').classList.toggle('flat',flat)
 $('view').classList.toggle('moving',mode===4)
 hint(mode===4?(step===placed.length?'Drag an item to move it. Tap to edit.':'Show all steps to move items.'):mode===5?'Tap an item to edit. Choose 3D to rotate.':'Drag to rotate or tilt. Tap an item to edit.')
 const scale=Math.min(510/width,304/height)
 unit=scale
 const xy=p=>{const [x,y]=project(p);return [330+(x-width/2)*scale,190+(y+height/2-(flat?0:st*sa*A))*scale]}
 const corners=([x,y,z],[a,b,c])=>[0,1,2,3,4,5,6,7].map(n=>xy([x+(n&1?a:0),y+(n&2?b:0),z+(n&4?c:0)]))
 const box=corners([0,0,0],[A,B,H])
 const path=(pts,attr)=>'<polyline points="'+pts.join(' ')+'" '+attr+'/>'
 const face=(pts,ids,fill,stroke='#202a3544')=>path([...ids,ids[0]].map(i=>pts[i]),'fill="'+fill+'" stroke="'+stroke+'" stroke-linejoin="round"')
 const line=(ids,back=false)=>path(ids.map(i=>box[i]),'fill="none" stroke="#53635c" stroke-width="1.5" '+(back?'stroke-dasharray="5 5"':''))
 let s=face(box,mode===5?[0,1,5,4]:[0,1,3,2],'#e2e7df')+line([0,2,3],true)+line([2,6],true)
 const blocks=placed.slice(0,step).map((b,n)=>{
  const [x,y,z]=b.p,[a,c,h]=b.d
  return {...b,n,p:mode<4?[[x,y,z],[y,L-x-a,z],[L-x-a,W-y-c,z],[W-y-c,x,z]][quadrant]:b.p,d:rot?[c,a,h]:b.d}
 })
 const behind=(a,b)=>a.p[0]+a.d[0]<=b.p[0]||a.p[1]>=b.p[1]+b.d[1]||a.p[2]+a.d[2]<=b.p[2]
 const before=(a,b)=>behind(a,b)&&!behind(b,a)
 while(blocks.length){
  const i=blocks.findIndex(b=>!blocks.some(a=>before(a,b)))
  const [b]=blocks.splice(Math.max(0,i),1),pt=corners(b.p,b.d)
  const bright=color(b.i),top=[4,5,7,6],front=[0,1,5,4],side=[1,3,7,5]
  s+='<g data-item="'+b.i+'" data-index="'+b.n+'">'
  if(mode!==4)s+=face(pt,front,bright)+face(pt,front,'#00000016')
  if(!flat)s+=face(pt,side,bright)+face(pt,side,'#00000038')
  if(mode!==5)s+=face(pt,top,bright)+face(pt,top,'#ffffff33')
  const mid=mode===5?[0,5]:[4,7],cx=(pt[mid[0]][0]+pt[mid[1]][0])/2,cy=(pt[mid[0]][1]+pt[mid[1]][1])/2
  if(Math.min(b.d[0],b.d[mode===5?2:1])*scale>33)s+='<circle cx="'+cx+'" cy="'+cy+'" r="13" fill="#fff" opacity=".9"/><text x="'+cx+'" y="'+(cy+5)+'" font-size="14" font-weight="bold" text-anchor="middle">'+(b.i+1)+'</text>'
  s+='</g>'
 }
 s+=flat?line(mode===4?[0,1,3,2,0]:[0,1,5,4,0]):line([0,1,3,7,6,4,0])+line([1,5,4])+line([5,7])
 function dim(i,j,x,y,v){
  const [a,b]=box[i],[c,d]=box[j],ang=Math.atan2(d-b,c-a)*180/Math.PI
  if(!flat&&Math.hypot(d-b,c-a)<56)return ''
  return '<g transform="translate('+((a+c)/2+x)+' '+((b+d)/2+y)+') rotate('+ang+')"><text fill="#4c5853" font-weight="bold" font-size="15" text-anchor="middle">'+v/10+' cm</text></g>'
 }
 s+=dim(0,1,0,31,A)+(flat?dim(0,mode===4?2:4,-19,0,mode===4?B:H):dim(1,3,16,26,B)+dim(0,4,-17,0,H))
 $('view').innerHTML=s
 for(const g of $('view').querySelectorAll('[data-index]')){
  const t=document.createElementNS('http://www.w3.org/2000/svg','title')
  const b=placed[g.dataset.index]
  t.textContent=b.name+' · '+format(b.d)+' cm'
  g.prepend(t)
 }
}
const viewEl=$('view')
function hint(text,bad=false){put('hint',text);$('hint').classList.toggle('bad',bad)}
function undoMove(){
 if(!moves.length)return
 stop();placed=moves.pop();refreshPlan();hint('Move undone.')
}
function previewMove(g,dx,dy){
 const item=placed[g.index],others=placed.filter(b=>b!==item)
 const p=[dx,-dy].map((delta,k)=>{
  const limit=bin[k]-item.d[k]
  const v=Math.max(0,Math.min(limit,Math.round(item.p[k]+delta/g.scale)))
  const edges=[0,limit]
  for(const b of others)for(const u of [b.p[k],b.p[k]+b.d[k]])edges.push(u,u-item.d[k])
  const near=edges.filter(x=>x>=0&&x<=limit).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v))[0]
  return Math.abs(near-v)*g.scale<7?near:v
 })
 const below=others.filter(b=>p.every((x,k)=>x<b.p[k]+b.d[k]&&x+item.d[k]>b.p[k]))
 p.push(Math.max(0,...below.map(b=>b.p[2]+b.d[2])))
 p.clear=item.clear
 const trialBlocks=[...others,{...item,p}]
 const error=below.some(b=>b.clear)?'Keep the top of fragile or protected items clear.':
  p[2]+item.d[2]>bin[2]?'Too high for this box.':
  !legal(p,item.d,others)?'The whole base needs support.':
  !others.every(b=>legal(b.p,b.d,trialBlocks.filter(a=>a!==b)))?'Move the item resting on it first.':''
 g.next=error?null:trialBlocks.sort((a,b)=>a.p[2]-b.p[2])
 const group=g.group
 group.parentNode.append(group)
 group.setAttribute('transform','translate('+(p[0]-item.p[0])*unit+','+(item.p[1]-p[1])*unit+')')
 group.style.opacity='.8'
 for(const line of group.querySelectorAll('polyline')){
  line.style.stroke=error?'#c33119':'#087748';line.style.strokeWidth=4
 }
 g.error=error
 hint(error||item.name+' · Left '+p[0]/10+' cm · Front '+p[1]/10+' cm · Base '+p[2]/10+' cm',!!error)
}
viewEl.onpointerdown=e=>{
 if(gesture||e.button!==0||!e.isPrimary)return
 stop()
 const group=e.target.closest('[data-index]')
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,heading,tilt,group,index:group?+group.dataset.index:-1,scale:unit*viewEl.getScreenCTM().a}
 viewEl.setPointerCapture(e.pointerId)
}
viewEl.onpointermove=e=>{
 const g=gesture
 if(!g||g.id!==e.pointerId)return
 const dx=e.clientX-g.x,dy=e.clientY-g.y
 if(!g.drag&&Math.hypot(dx,dy)<4)return
 g.drag=true;viewEl.classList.add('dragging')
 if(mode===0){
  heading=g.heading-dx*5/viewEl.clientWidth
  tilt=Math.min(1.49,Math.max(.08,g.tilt+dy*2/viewEl.clientHeight))
  draw()
 }else if(mode===4&&g.group&&+$('slide').value===placed.length)previewMove(g,dx,dy)
}
function endDrag(e){
 const g=gesture
 if(!g||e.pointerId!==g.id)return
 gesture=null;viewEl.classList.remove('dragging')
 if(e.type!=='pointerup'){draw();return}
 if(!g.drag&&g.group){edit(placed[g.index].i);return}
 if(g.next){
  moves.push(placed)
  if(moves.length>60)moves.shift()
  placed=g.next;refreshPlan();hint('Item moved. Packing order updated.')
 }else if(g.error){draw();hint(g.error+' Move cancelled.',true)}
}
viewEl.onpointerup=viewEl.onpointercancel=viewEl.onlostpointercapture=endDrag
$('box').oninput=plan
plan()
