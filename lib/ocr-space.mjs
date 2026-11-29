export const MAX_IMAGE_BYTES = 900000;
export class OcrError extends Error { constructor(message, status=502) { super(message); this.status=status; } }
export function validateImage(image) {
 if(typeof image!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))throw new OcrError('Envie uma foto JPG válida.',400);
 const payload=image.slice(image.indexOf(',')+1);
 if(payload.length%4!==0||payload.length*3/4>MAX_IMAGE_BYTES)throw new OcrError('A foto está muito grande. Tente fotografar novamente.',413);
 if(!payload.startsWith('/9j/'))throw new OcrError('Formato de imagem inválido.',400);
 return image;
}
export function normalizeOcrText(text) {
 return text.replace(/\r/g,'').split('\n').map(line=>line.replace(/^\s*#{1,6}\s+/,'').replace(/^\s*[-*]\s+/,'').replace(/\*\*([^*]+)\*\*/g,'$1').trim()).filter(Boolean).join('\n');
}
export async function readComandaImage(image,key,{fetcher=fetch,signal}={}) {
 validateImage(image);
 if(!key)throw new OcrError('O leitor online ainda não está configurado.',503);
 const form=new FormData();
 form.set('base64Image',image);form.set('OCREngine','3');form.set('isOverlayRequired','false');form.set('isCreateSearchablePdf','false');
 const timeout=AbortSignal.timeout(90000);
 let response;
 try{response=await fetcher('https://api.ocr.space/parse/image',{method:'POST',headers:{apikey:key},body:form,signal:signal?AbortSignal.any([signal,timeout]):timeout});}
 catch{throw new OcrError('A leitura não respondeu a tempo ou a conexão caiu. Tente novamente.',504);}
 if(!response.ok)throw new OcrError(response.status===429?'O leitor atingiu o limite temporário de uso. Aguarde e tente novamente.':'O serviço de leitura está indisponível. Tente novamente.',response.status===429?429:502);
 let data;try{data=await response.json();}catch{throw new OcrError('O serviço de leitura retornou uma resposta inválida.');}
 if(data.IsErroredOnProcessing||Number(data.OCRExitCode)!==1||!Array.isArray(data.ParsedResults)||data.ParsedResults.some(p=>Number(p.FileParseExitCode)!==1))throw new OcrError('Não foi possível concluir a leitura desta foto. Tente novamente com boa luz.');
 const text=normalizeOcrText(data.ParsedResults.map(p=>p.ParsedText||'').join('\n'));
 if(!text.trim())throw new OcrError('Não encontramos texto legível nesta comanda.',422);
 if(text.length>12000)throw new OcrError('Há texto demais na imagem. Fotografe somente a comanda.',422);
 return {text};
}
