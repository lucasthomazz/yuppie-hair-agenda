import {context,reply,fail} from '../../../lib/server';
import {validDate} from '../../../lib/domain.mjs';
import {HttpError} from '../../../lib/security';
export async function GET(request:Request){try{
 const c=await context(request),params=new URL(request.url).searchParams;
 const from=params.get('from')||'',to=params.get('to')||'',requested=params.get('staff')||'all';
 if(!validDate(from)||!validDate(to)||from>to||(Date.parse(to)-Date.parse(from))/86400000>62)throw new HttpError('Selecione até dois meses do calendário.');
 if(requested!=='all'&&!/^[-a-zA-Z0-9_]{8,80}$/.test(requested))throw new HttpError('Profissional inválido.');
 if(c.staffScope&&requested!=='all'&&requested!==c.staffScope)throw new HttpError('Você só pode consultar sua agenda.',403);
 const staff=c.staffScope||(requested==='all'?null:requested);
 const rows=await c.db.prepare("SELECT DISTINCT date FROM appointments WHERE owner=? AND date BETWEEN ? AND ? AND status='scheduled' AND lifecycle IN ('booked','confirmed','ongoing','delayed')"+(staff?' AND staff_id=?':'')+' ORDER BY date').bind(c.owner,from,to,...(staff?[staff]:[])).all<{date:string}>();
 return reply({dates:rows.results.map(row=>row.date),from,to});
}catch(e){return fail(e);}}
