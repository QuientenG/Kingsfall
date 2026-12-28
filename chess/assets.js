// Loads models and textures and reports progress.
import * as THREE from 'three';
export async function load(onProgress,small){
  const T='pawn knight bishop queen king rook horse'.split(' '),jobs=[],tex={},data={};let done=0,total=0;
  const step=n=>{done+=n;onProgress(Math.min(1,done/total))};
  const add=(w,f)=>{total+=w;jobs.push(()=>f().then(()=>step(w)))};
  const get=async(u,k='json')=>{for(let i=0;;i++)try{const r=await fetch('assets/'+u);if(!r.ok)throw new Error(u+' '+r.status);return await r[k]()}catch(e){if(i>1)throw e;await new Promise(r=>setTimeout(r,600))}};
  const im=(key,file,srgb,o={})=>add(3,async()=>{const b=await get(file,'blob');const bm=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none',...(o.max?{resizeWidth:o.max,resizeHeight:o.max,resizeQuality:'high'}:{})});
    const t=new THREE.Texture(bm);t.flipY=false;t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=o.an||4;t.needsUpdate=true;if(o.sky){t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}tex[key]=t});
  for(const n of[...T,'weapons','castle','crowd'])add(4,async()=>{data[n]=await get(n+'.json')});
  for(const n of T)for(const s of['w','b','n','orm'])im(n+'_'+s,`${n}_${s}.jpg`,s==='w'||s==='b',{max:small&&s==='orm'?512:0});
  for(const n of['antique_estoc','kite_shield'])for(const s of'dna')im(n+'_'+s,`${n}_${s}.jpg`,s==='d');
  for(const n of['mud','stone','burnt','field'])for(const s of'dn')im(n+'_'+s,`${n}_${s}.jpg`,s==='d',{an:8});
  for(const n of['wood','fort_wall','fort_trim','fort_plaster'])for(const s of'dn')im(n+'_'+s,`${n}_${s}.jpg`,s==='d');
  im('sky','sky.jpg',true,{sky:1,clamp:1});
  add(3,async()=>{const bm=await createImageBitmap(await get('env.png','blob'),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0);
    const s=x.getImageData(0,0,c.width,c.height).data,f=new Float32Array(s.length),W=c.width,H=c.height;for(let y=0;y<H;y++)for(let i=0;i<W;i++){const a=(y*W+i)*4,b=((H-1-y)*W+i)*4;for(let k=0;k<3;k++)f[b+k]=2**(s[a+k]/255*5)-1;f[b+3]=1}
    const t=new THREE.DataTexture(f,W,H,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;tex.env=t});
  let i=0;await Promise.all(Array.from({length:6},async()=>{while(i<jobs.length)await jobs[i++]()}));return{data,tex}}
