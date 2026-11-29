import { validDate } from './domain.mjs';

export async function collectReport(fetchPage) {
 const rows=[], seen=new Set();
 for(let page=0;page<=10000;page++){
  const result=await fetchPage(page);
  if(result.hasMore&&!result.appointments.length)throw new Error('Os registros mudaram. Gere o relatório novamente.');
  for(const row of result.appointments){if(seen.has(row.id))throw new Error('Os registros mudaram ou se repetiram. Gere o relatório novamente.');seen.add(row.id);rows.push(row);}
  if(!result.hasMore)return rows;
 }
 throw new Error('Selecione um período menor para gerar o relatório completo.');
}
const names={booked:'Agendado',confirmed:'Confirmado',ongoing:'Em atendimento',delayed:'Atrasado',completed:'Concluído',no_show:'Não compareceu'};
const cell=value=>'"'+String(value??'').replace(/^(?=\s*[=+@-])|^(?=[\t\r\n])/,"'").replaceAll('"','""')+'"';
const amount=value=>(value/100).toFixed(2).replace('.',',');
export function reportCsv(rows){return '\uFEFF'+[['Cliente','Data do serviço','Horário','Profissional','Serviço','Valor','Recebido','Saldo','Situação','Motivo do cancelamento'],...rows.map(b=>[b.client,b.date,b.time,b.staffName,b.description,amount(b.priceCents),amount(b.paidCents),amount(Math.max(0,b.priceCents-b.paidCents)),b.status==='cancelled'?'Cancelado':b.status==='paid'?'Concluído':names[b.lifecycle]||b.lifecycle,b.cancelReason])].map(row=>row.map(cell).join(';')).join('\r\n');}

const brazilDate=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
function firstInstantOfDay(date){
 // Find the first instant of a civil day, including historical DST days whose
 // clocks skipped midnight. A fixed -03:00 offset would misclassify receipts.
 const anchor=Date.parse(date+'T12:00:00Z');let low=anchor-36*3600000,high=anchor+12*3600000;
 while(low<high){const middle=Math.floor((low+high)/2);if(brazilDate.format(middle)<date)low=middle+1;else high=middle;}
 return new Date(low).toISOString();
}
export function cashPeriod(from,to){
 if(!validDate(from)||!validDate(to)||from>to||(Date.parse(to)-Date.parse(from))/86400000>366)throw new Error('Escolha um período válido de até um ano.');
 const next=new Date(to+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);
 return {start:firstInstantOfDay(from),end:firstInstantOfDay(next.toISOString().slice(0,10))};
}

export function cashTotals(rows){
 const byMethod=new Map();let receivedCents=0,refundCents=0,count=0;
 for(const row of rows){
  const multiplier=Number(row.count??1);const received=Number(row.receivedCents??Math.max(0,row.amountCents));const refund=Number(row.refundCents??Math.max(0,-row.amountCents));
  const method=row.method||'unknown';const group=byMethod.get(method)||{method,receivedCents:0,refundCents:0,netCents:0,count:0};
  group.receivedCents+=received;group.refundCents+=refund;group.netCents+=received-refund;group.count+=multiplier;byMethod.set(method,group);
  receivedCents+=received;refundCents+=refund;count+=multiplier;
 }
 return {receivedCents,refundCents,netCents:receivedCents-refundCents,count,byMethod:Array.from(byMethod.values()).sort((a,b)=>a.method.localeCompare(b.method))};
}

export async function collectCashReport(fetchPage){
 const rows=[],seen=new Set();let expected=null;
 for(let page=0;page<=10000;page++){
  const result=await fetchPage(page);
  if(expected!==null&&expected!==result.totals.count)throw new Error('Os movimentos mudaram. Gere o relatório novamente.');
  expected=result.totals.count;
  for(const row of result.movements){if(seen.has(row.id))throw new Error('Os movimentos mudaram ou se repetiram. Gere o relatório novamente.');seen.add(row.id);rows.push(row);}
  if(!result.hasMore){if(rows.length!==expected)throw new Error('Os movimentos mudaram. Gere o relatório completo novamente.');return rows;}
  if(!result.movements.length)throw new Error('Os movimentos mudaram. Gere o relatório novamente.');
 }
 throw new Error('Escolha um período menor para gerar o relatório completo.');
}

const cashMethods={pix:'Pix',cash:'Dinheiro',debit:'Débito',credit:'Crédito',unknown:'Não informado'};
const movementDate=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function cashReportCsv(rows){
 const header=['Data do movimento (Brasília)','Data do serviço','Cliente','Profissional','Operação','Forma de pagamento','Valor do movimento','Origem','Atendimento'].map(cell).join(';');
 const lines=rows.map(row=>[movementDate.format(new Date(row.createdAt)),row.serviceDate,row.client,row.staffName,row.amountCents<0?'Estorno':'Recebimento',cashMethods[row.method]||'Não informado',amount(row.amountCents),row.source==='legacy'?'Legado':'Registro de pagamento',row.appointmentId].map((value,index)=>index===6?'"'+value+'"':cell(value)).join(';'));
 return '\uFEFF'+[header,...lines].join('\r\n');
}
