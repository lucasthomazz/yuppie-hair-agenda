import { validDate } from './domain.mjs';
import { HttpError } from './security';
import { operationalVersion } from './server';
import { MAX_BACKUP_FILE_BYTES } from './backup';

type ExportContext = {db:D1Database;owner:string};
type Range = {from:string;to:string};
function exportRange(params:URLSearchParams):Range|null {
 const from=params.get('from'),to=params.get('to');
 if(from===null&&to===null)return null;
 if(!from||!to||!validDate(from)||!validDate(to)||from>to)throw new HttpError('Informe início e fim válidos para o período da cópia.');
 return {from,to};
}

// Build a bounded document before returning headers: an oversized export must
// produce a useful error, never a partially downloaded/unrecoverable file.
export async function serializeBackup(c:ExportContext,params:URLSearchParams){
 const range=exportRange(params),version=await operationalVersion(c.db,c.owner);
 const fragments:string[]=[],encoder=new TextEncoder();let bytes=0;
 const append=(text:string)=>{bytes+=encoder.encode(text).byteLength;if(bytes>MAX_BACKUP_FILE_BYTES)throw new HttpError('A cópia ultrapassa 12 MB. Exporte períodos menores e guarde cada arquivo para recuperação.',413);fragments.push(text);};
 append(JSON.stringify({format:3,salonId:c.owner,exportedAt:new Date().toISOString(),scope:range?'period':'operational',...(range?{range}:{})}).slice(0,-1));
 const tables=[['staff','staff','owner','id'],['appointments','appointments','owner','id'],['payments','payment_records','salon_id','id'],['blocks','schedule_blocks','salon_id','id'],['settings','salon_settings','salon_id','salon_id'],['events','audit_records','salon_id','id']];
 for(const [key,table,owner,id] of tables){
  append(',"'+key+'":[');let cursor='',first=true;
  while(true){
   let where='',extra:string[]=[];
   if(range){
    if(key==='appointments'||key==='blocks'){where=' AND date BETWEEN ? AND ?';extra=[range.from,range.to];}
    if(key==='payments'){where=' AND appointment_id IN (SELECT id FROM appointments WHERE owner=? AND date BETWEEN ? AND ?)';extra=[c.owner,range.from,range.to];}
    if(key==='events'){where=' AND (appointment_id IN (SELECT id FROM appointments WHERE owner=? AND date BETWEEN ? AND ?) OR (appointment_id IS NULL AND substr(created_at,1,10) BETWEEN ? AND ?))';extra=[c.owner,range.from,range.to,range.from,range.to];}
   }
   const page=await c.db.prepare(`SELECT * FROM ${table} WHERE ${owner}=? AND ${id}>?${where} ORDER BY ${id} LIMIT 250`).bind(c.owner,cursor,...extra).all<Record<string,unknown>>();
   for(const row of page.results){append((first?'':',')+JSON.stringify(row));first=false;cursor=String(row[id]);}
   if(page.results.length<250)break;
  }
  append(']');
 }
 if(await operationalVersion(c.db,c.owner)!==version)throw new HttpError('A agenda mudou durante a exportação. Tente novamente para obter uma cópia consistente.',409);
 append('}');return fragments.join('');
}
