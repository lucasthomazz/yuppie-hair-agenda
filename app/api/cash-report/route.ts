import {context,fail,reply,requireAdmin,audit} from '../../../lib/server';
import {dateRange} from '../../../lib/operations';
import {cashPeriod,cashTotals,type CashMovement} from '../../../lib/reports.mjs';
import {HttpError,rateLimit} from '../../../lib/security';

const PAGE_SIZE=100;

export async function GET(request:Request){
 try{
  const c=await context(request);requireAdmin(c);
  const url=new URL(request.url);const {start:from,end:to}=dateRange(url);
  const {start,end}=cashPeriod(from,to);
  const staff=url.searchParams.get('staff')||'all';
  if(staff!=='all'&&!/^[-a-zA-Z0-9_]{8,80}$/.test(staff))throw new HttpError('Selecione um profissional válido.');
  if(c.staffScope&&staff!=='all'&&staff!==c.staffScope)throw new HttpError('Profissional não autorizado.',403);
  const scope=c.staffScope||(staff==='all'?null:staff);
  if(scope&&!await c.db.prepare('SELECT id FROM staff WHERE owner=? AND id=?').bind(c.owner,scope).first())throw new HttpError('Profissional não encontrado.',404);
  const pageText=url.searchParams.get('page')||'0';
  if(!/^\d{1,5}$/.test(pageText)||Number(pageText)>10000)throw new HttpError('Página de relatório inválida.');
  const page=Number(pageText);
  if(page===0){await rateLimit(c.db,'cash-report:'+c.actor,60,60000);await audit(c,'cash-report-read',null,JSON.stringify({from,to,staff}));}
  // Legacy paid records represent their original receipt; subsequent refunds
  // remain individual negative payment records and must not be subtracted twice.
  const staffWhere=scope?' AND a.staff_id=?':'';
  const sql=`SELECT 'payment:'||p.id AS id,a.id AS appointmentId,strftime('%Y-%m-%dT%H:%M:%fZ',p.created_at) AS createdAt,a.date AS serviceDate,a.client,a.staff_id AS staffId,a.staff_name AS staffName,p.amount AS amountCents,COALESCE(p.method,'unknown') AS method,'payment' AS source FROM payment_records p JOIN appointments a ON a.id=p.appointment_id AND a.owner=p.salon_id WHERE p.salon_id=? AND julianday(p.created_at)>=julianday(?) AND julianday(p.created_at)<julianday(?)${staffWhere}
   UNION ALL SELECT 'legacy:'||a.id,a.id,strftime('%Y-%m-%dT%H:%M:%fZ',a.closed_at),a.date,a.client,a.staff_id,a.staff_name,a.price_cents,COALESCE(a.payment,'unknown'),'legacy' FROM appointments a WHERE a.owner=? AND a.status='paid' AND julianday(a.closed_at)>=julianday(?) AND julianday(a.closed_at)<julianday(?)${staffWhere}`;
  const args=[c.owner,start,end,...(scope?[scope]:[]),c.owner,start,end,...(scope?[scope]:[])];
  const [movements,totals,undated]=await c.db.batch([
   c.db.prepare(`SELECT * FROM (${sql}) ORDER BY createdAt,id LIMIT ? OFFSET ?`).bind(...args,PAGE_SIZE+1,page*PAGE_SIZE),
   c.db.prepare(`SELECT method,COALESCE(SUM(CASE WHEN amountCents>0 THEN amountCents ELSE 0 END),0) AS receivedCents,COALESCE(SUM(CASE WHEN amountCents<0 THEN -amountCents ELSE 0 END),0) AS refundCents,COUNT(*) AS count FROM (${sql}) GROUP BY method`).bind(...args),
   c.db.prepare(`SELECT COUNT(*) AS count FROM (SELECT a.id FROM appointments a WHERE a.owner=? AND a.status='paid' AND julianday(a.closed_at) IS NULL${staffWhere} UNION ALL SELECT p.id FROM payment_records p JOIN appointments a ON a.id=p.appointment_id AND a.owner=p.salon_id WHERE p.salon_id=? AND julianday(p.created_at) IS NULL${staffWhere})`).bind(c.owner,...(scope?[scope]:[]),c.owner,...(scope?[scope]:[]))
  ]);
  const withoutDate=Number((undated.results[0] as {count:number}|undefined)?.count||0);
  const warnings=withoutDate?[`${withoutDate} registro(s) antigo(s) sem data financeira válida não puderam ser atribuídos a um dia e não entram nestes totais. Consulte os atendimentos de origem antes de corrigir; não registre o valor novamente.`]:[];
  return reply({movements:movements.results.slice(0,PAGE_SIZE) as unknown as CashMovement[],hasMore:movements.results.length>PAGE_SIZE,page,totals:cashTotals(totals.results as {method:string;receivedCents:number;refundCents:number;count:number}[]),from,to,timeZone:'America/Sao_Paulo',warnings});
 }catch(e){return fail(e);}
}
