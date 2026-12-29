const canvas=$('photo'),ctx=canvas.getContext('2d',{willReadFrequently:true})
let image,rects=[],ref,start
function openScan(){stop();$('scanner').showModal()}
function sample(){
 canvas.width=840;canvas.height=400
 ctx.fillStyle='#35444a';ctx.fillRect(0,0,840,400)
 ;[[40,45,150,150,'#f9fafb'],[240,35,330,180,'#f0a06b'],[625,40,150,315,'#91c884'],[55,250,495,120,'#77b8eb']].forEach(([x,y,w,h,c])=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)})
 $('known').value=10;$('common').value='';beginScan()
}
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
 const pic=await createImageBitmap(f)
 const factor=Math.min(1,1300/Math.max(pic.width,pic.height))
 canvas.width=Math.round(pic.width*factor);canvas.height=Math.round(pic.height*factor)
 ctx.drawImage(pic,0,0,canvas.width,canvas.height);pic.close();$('common').value='';beginScan()
 }catch{put('scanNote','Could not open the image. Try a JPG or PNG.')}
 e.target.value=''
}
function beginScan(){
 image=ctx.getImageData(0,0,canvas.width,canvas.height)
 $('threshold').value=62;$('review').hidden=false;detect()
}
// Estimate background colour from corner patches. Segment by RGB distance.
function detect(){
 const {width:w,height:h,data}=image,N=w*h
 const bg=[0,1,2].map(k=>{
 let samples=[]
 for(let i=0;i<Math.min(w,12);i++)for(let j=0;j<Math.min(h,12);j++)
 for(let x of [i,w-1-i])for(let y of [j,h-1-j])samples.push(data[4*(x+y*w)+k])
 return samples.sort((a,b)=>a-b)[Math.floor(samples.length/2)]
 })
 const mask=new Uint8Array(N),queue=new Int32Array(N),cut=(+$('threshold').value)**2
 for(let i=0;i<N;i++)mask[i]=(data[i*4]-bg[0])**2+(data[i*4+1]-bg[1])**2+(data[i*4+2]-bg[2])**2>cut
 rects=[]
 for(let i=0;i<N;i++){
 if(!mask[i])continue
 let head=0,tail=1,left=w,right=0,top=h,bottom=0
 mask[i]=0;queue[0]=i
 function add(j){if(mask[j]){mask[j]=0;queue[tail++]=j}}
 while(head<tail){
 const p=queue[head++],x=p%w,y=Math.floor(p/w)
 left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
 if(x)add(p-1);if(x<w-1)add(p+1);add(p-w);add(p+w)
 }
 if(tail>N*.001&&left>0&&right<w-1&&top>0&&bottom<h-1&&right-left>6&&bottom-top>6)rects.push({x:left,y:top,w:right-left+1,h:bottom-top+1})
 }
 rects=rects.slice(0,41)
 ref=rects.filter(r=>Math.abs(r.w/r.h-1)<.16).sort((a,b)=>Math.abs(a.w/a.h-1)-Math.abs(b.w/b.h-1))[0]
 renderRows()
}
function paint(extra){
 ctx.putImageData(image,0,0);let i=0
 for(const r of [...rects,extra].filter(Boolean)){
 const unit=Math.max(1,canvas.width/510)
 ctx.strokeStyle=r===ref?'#79fb96':'#ff712c';ctx.lineWidth=2*unit;ctx.strokeRect(r.x,r.y,r.w,r.h)
 ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(r.x,r.y,22*unit,20*unit)
 ctx.fillStyle='black';ctx.font='bold '+13*unit+'px Arial';ctx.fillText(r===ref?'R':++i,r.x+4*unit,r.y+15*unit)
 }
}
function renderRows(){
 paint();$('scanRows').replaceChildren()
 const ok=ref&&$('known').checkValidity()&&+$('known').value>0
 put('scanNote',!ref?'Drag around your reference square or tap its outline to mark R.':!ok?'Enter a valid reference size.':(rects.length-1)+' items found. Check that R is your paper square. Green = reference, orange = item.'+(Math.abs(ref.w/ref.h-1)>.12?' Reference looks tilted. Retake directly overhead.':''))
 let i=0
 for(const r of rects){
 const div=document.createElement('div');div.className='scanrow'
 div.innerHTML='<b>'+(r===ref?'R':++i)+'</b>'
 if(r===ref||!ok)div.innerHTML+='<span style="grid-column:span 3">'+(r===ref?'Reference square':'Select R first')+'</span>'
 else{
 const side=+$('known').value
 div.innerHTML+=dims([+(r.w*side/ref.w).toFixed(1),+(r.h*side/ref.h).toFixed(1),r.height||$('common').value])
 div.querySelectorAll('input')[2].oninput=e=>r.height=e.target.value
 }
 const b=document.createElement('button');b.textContent='✕';b.setAttribute('aria-label','Remove outline')
 b.onclick=()=>{if(r===ref)ref=null;rects=rects.filter(v=>v!==r);renderRows()}
 div.append(b);$('scanRows').append(div)
 }
}
$('common').oninput=()=>{for(const r of rects)r.height=$('common').value;for(const row of $('scanRows').children){const h=row.querySelectorAll('input')[2];if(h)h.value=$('common').value}}
$('known').onchange=renderRows
function pos(e){
 const b=canvas.getBoundingClientRect()
 return [Math.max(0,Math.min(canvas.width,(e.clientX-b.left)*canvas.width/b.width)),Math.max(0,Math.min(canvas.height,(e.clientY-b.top)*canvas.height/b.height))]
}
function bounds([x,y]){return {x:Math.min(start[0],x),y:Math.min(start[1],y),w:Math.abs(x-start[0]),h:Math.abs(y-start[1])}}
canvas.onpointerdown=e=>{start=pos(e);canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(start)paint(bounds(pos(e)))}
canvas.onpointercancel=()=>{start=null;paint()}
canvas.onpointerup=e=>{
 if(!start)return
 const [x,y]=pos(e),b=bounds([x,y]);start=null
 if(b.w>canvas.width*.015&&b.h>canvas.height*.015){rects.push(b);if(!ref)ref=b}
 else ref=rects.slice().reverse().find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||ref
 renderRows()
}
function importScan(){
 if(!ref||rects.length<2)return alert('Mark a reference square and at least one item.')
 if(!+$('known').value||!$('known').reportValidity())return
 const rows=Array.from($('scanRows').children).filter(row=>row.querySelector('input'))
 if(rows.length+total()>40)return alert('Up to 40 pieces. Remove extra outlines or clear the demo items first.')
 for(const input of $('scanRows').querySelectorAll('input'))if(!input.reportValidity())return
 for(const row of rows)items.push({name:'Scanned item '+(items.length+1),d:Array.from(row.querySelectorAll('input'),x=>+x.value),q:1,pad:0})
 $('scanner').close();plan();$('review').hidden=true;put('scanNote','Photos stay in your browser.')
 $('list').scrollIntoView({block:'nearest'})
}
