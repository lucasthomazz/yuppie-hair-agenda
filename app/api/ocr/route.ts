import {rateLimit} from '../../../lib/security';
import {env} from 'cloudflare:workers';
import {context,body,reply,fail} from '../../../lib/server';
import {readComandaImage,OcrError} from '../../../lib/ocr-space.mjs';
// No image, provider response or secret is written to storage or logs.
const MAX_BODY=1220000;
export async function POST(request:Request){
 try{
  const c=await context(request,MAX_BODY);await rateLimit(c.db,'ocr:'+c.actor,20,3600000);
  const data=await body(request,MAX_BODY);
  const key=(env as unknown as {OCR_SPACE_API_KEY?:string}).OCR_SPACE_API_KEY;
  return reply(await readComandaImage(data.image,key,{signal:request.signal}));
 }catch(e){return e instanceof OcrError?reply({error:e.message},e.status):fail(e);}
}
