self.onmessage=async({data:{bitmap}})=>{
 let pipe,tesseract,outcome;
 const progress=(label,value)=>self.postMessage({type:'progress',label,value});
 try{
  if(typeof OffscreenCanvas==='undefined')throw new Error('Este navegador não oferece os recursos necessários para a leitura manuscrita local. Abra no Safari ou Chrome atualizado.');
  progress('Preparando a foto manuscrita',0);
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const c=new OffscreenCanvas(Math.round(bitmap.width*scale),Math.round(bitmap.height*scale));const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();bitmap=null;const original=ctx.getImageData(0,0,c.width,c.height);let blue=0;
  for(let i=0;i<original.data.length;i+=4)if(original.data[i+2]-original.data[i]>9&&original.data[i+2]-original.data[i+1]>1)blue++;
  const useBlue=blue>c.width*c.height*.0005;
  const {pipeline,env,RawImage}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1;env.backends.onnx.logLevel='error';
  progress('Baixando leitor manuscrito no celular. Na primeira vez pode demorar.',2);
  pipe=await pipeline('image-to-text','Xenova/trocr-small-handwritten',{progress_callback:p=>{if(p.status==='progress')progress('Carregando leitor manuscrito no celular',Math.min(18,2+(p.progress||0)*.16));}});
  importScripts('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');tesseract=await self.Tesseract.createWorker('por',1,{cacheMethod:'none'});await tesseract.setParameters({tessedit_pageseg_mode:'6'});
  const {combineReadings}=await import('./ocr-consensus.mjs');const readings=[];let variant=0;
  for(const threshold of [4,9])for(const angle of [0,4,9]){
   const image=new ImageData(new Uint8ClampedArray(original.data),c.width,c.height);let x0=c.width,y0=c.height,x1=0,y1=0;
   for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;const r=image.data[i],g=image.data[i+1],b=image.data[i+2];const ink=useBlue?(b-r>threshold&&b-g>1):((r+g+b)/3<100+threshold*2&&x>c.width*.04&&x<c.width*.96&&y>c.height*.03&&y<c.height*.97);image.data[i]=image.data[i+1]=image.data[i+2]=ink?0:255;if(ink){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
   if(x1<=x0||y1<=y0)continue;ctx.putImageData(image,0,0);const out=new OffscreenCanvas((x1-x0+120)*2,(y1-y0+180)*2);const oc=out.getContext('2d',{willReadFrequently:true});oc.fillStyle='white';oc.fillRect(0,0,out.width,out.height);oc.translate(out.width/2,out.height/2);oc.rotate(angle*Math.PI/180);oc.scale(2,2);oc.drawImage(c,x0,y0,x1-x0+1,y1-y0+1,-(x1-x0)/2,-(y1-y0)/2,x1-x0+1,y1-y0+1);
   const pixels=oc.getImageData(0,0,out.width,out.height);const rows=[];for(let y=0;y<out.height;y++){let count=0;for(let x=0;x<out.width;x++)if(pixels.data[(y*out.width+x)*4]<128)count++;if(count>8)rows.push(y);}const groups=[];for(const y of rows){const last=groups[groups.length-1];if(!last||y-last[1]>20)groups.push([y,y]);else last[1]=y;}const lines=groups.filter(([a,b])=>b-a>=12);if(!lines.length||lines.length>14)continue;
   const printed=await tesseract.recognize(await out.convertToBlob({type:'image/png'}));const printedLines=printed.data.lines?.map(l=>l.text.trim()).filter(Boolean)||[];if(printedLines.length===lines.length)readings.push(printedLines);
   const handwriting=[];for(let index=0;index<lines.length;index++){const[a,b]=lines[index];let left=out.width,right=0;for(let y=a;y<=b;y++)for(let x=0;x<out.width;x++)if(pixels.data[(y*out.width+x)*4]<128){left=Math.min(left,x);right=Math.max(right,x);}const line=new OffscreenCanvas(right-left+41,b-a+41);const lc=line.getContext('2d');lc.fillStyle='white';lc.fillRect(0,0,line.width,line.height);lc.drawImage(out,left,a,right-left+1,b-a+1,20,20,right-left+1,b-a+1);const px=lc.getImageData(0,0,line.width,line.height);const image=new RawImage(px.data,px.width,px.height,4);const result=await pipe(image,{max_new_tokens:96});handwriting.push(result[0]?.generated_text||'');line.width=1;line.height=1;progress('Conferindo a escrita. A foto continua no celular.',20+Math.round(78*(variant+(index+1)/lines.length)/6));}
   readings.push(handwriting);out.width=1;out.height=1;variant++;
  }
  const text=combineReadings(readings);if(!text.trim())throw new Error('Não foi possível reconhecer esta escrita. Você pode preencher ou corrigir os campos manualmente.');outcome={type:'result',text};
 }catch(error){outcome={type:'error',message:error?.message||'Não foi possível ler a escrita neste celular.'};}
 finally{bitmap?.close();await tesseract?.terminate().catch(()=>{});await pipe?.dispose().catch(()=>{});self.postMessage(outcome||{type:'error',message:'Não foi possível concluir a leitura.'});}
};
