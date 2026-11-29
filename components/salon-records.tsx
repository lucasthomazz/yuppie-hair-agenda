'use client';
import AnimatedDetails from './animated-details';
import {AnimatedStatus} from './motion-scenes';
import {useState} from 'react';
import {Download,FileText,LoaderCircle} from 'lucide-react';
import {api,type Data,type Staff,day,shift,errorMessage,money,paymentNames} from '../lib/contracts';
import {validDate} from '../lib/domain.mjs';
import {collectReport,reportCsv,collectCashReport,cashReportCsv,type CashReport} from '../lib/reports.mjs';
import {downloadReport} from './settings-backup';

export default function SalonRecords({staff,notify,today=day()}:{staff:Staff[];notify:(message:string)=>void;today?:string}){
 const [kind,setKind]=useState<'services'|'cash'>('services'),[from,setFrom]=useState(shift(today,-30)),[to,setTo]=useState(today),[person,setPerson]=useState('all'),[state,setState]=useState('all'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[count,setCount]=useState<number|null>(null),[cash,setCash]=useState<CashReport|null>(null);
 const invalid=!validDate(from)||!validDate(to)||from>to||(Date.parse(to)-Date.parse(from))/86400000>366;
 function changed(){setError('');setCount(null);setCash(null);}
 function cashPage(page:number){return api<CashReport>('cash-report?'+new URLSearchParams({from,to,staff:person,page:String(page)}));}
 async function preview(){
  if(busy||invalid)return;setBusy(true);setError('');setCash(null);
  try{const result=await cashPage(0);setCash(result);setCount(result.totals.count);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}
 }
 async function generate(){
  if(busy||invalid)return;setBusy(true);setError('');setCount(null);
  try{
   if(kind==='cash'){
    const rows=await collectCashReport(async page=>{const result=await cashPage(page);if(page===0)setCash(result);return result;});
    setCount(rows.length);if(!rows.length)return;
    downloadReport(cashReportCsv(rows),`yuppie-caixa-${from}-a-${to}.csv`,'text/csv;charset=utf-8');notify(`Relatório de caixa com ${rows.length} movimentos gerado.`);
   }else{
    const rows=await collectReport(page=>api<Data>('data?'+new URLSearchParams({mode:'history',from,to,staff:person,state,page:String(page)})));
    setCount(rows.length);if(!rows.length)return;
    downloadReport(reportCsv(rows),`yuppie-atendimentos-${from}-a-${to}.csv`,'text/csv;charset=utf-8');notify(`Relatório com ${rows.length} atendimentos gerado.`);
   }
  }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
 }
 return <AnimatedDetails className="settings-group salon-records" summary={<><FileText size={19} aria-hidden="true"/>Registros</>}>
  <fieldset className="booking-fields" disabled={busy}>
   <label>O que consultar?<select value={kind} onChange={e=>{setKind(e.target.value as 'services'|'cash');changed();}}><option value="services">Atendimentos · pela data do serviço</option><option value="cash">Caixa · pela data do pagamento</option></select></label>
   <p className="settings-report-explanation">{kind==='cash'?'Caixa reúne recebimentos e estornos na data em que foram registrados, no horário de Brasília. A data do serviço pode ser diferente.':'Atendimentos concluídos, cancelados e faltas pela data do serviço. Selecione “Com saldo a receber” para consultar pendências.'}</p>
   <div className="field-grid backup-period-fields"><label>Início do relatório<input type="date" value={from} onChange={e=>{setFrom(e.target.value);changed();}}/></label><label>Fim do relatório<input type="date" value={to} onChange={e=>{setTo(e.target.value);changed();}}/></label></div>
   <label>Profissional do relatório<select value={person} onChange={e=>{setPerson(e.target.value);changed();}}><option value="all">Toda a equipe</option>{staff.map(row=><option key={row.id} value={row.id}>{row.name}{row.active?'':' (arquivado)'}</option>)}</select></label>
   {kind==='services'&&<label>Situação do relatório<select value={state} onChange={e=>{setState(e.target.value);changed();}}><option value="all">Todos os registros do histórico</option><option value="completed">Concluídos</option><option value="cancelled">Cancelados</option><option value="no_show">Não compareceram</option><option value="outstanding">Com saldo a receber</option></select></label>}
  </fieldset>
  {invalid&&<p className="form-error" role="alert">Selecione um período válido de até um ano.</p>}
  {error&&<p className="form-error" role="alert">{error}</p>}
  {kind==='cash'&&<button type="button" className="button secondary full" disabled={busy||invalid} onClick={()=>void preview()}>{busy?<LoaderCircle className="spin" size={18} aria-hidden="true"/>:null}Consultar totais do caixa</button>}
  {kind==='cash'&&cash&&<section className="cash-report-preview" aria-label="Totais do caixa no período"><h3>{cash.totals.count} {cash.totals.count===1?'movimento':'movimentos'} no período</h3>{cash.warnings?.map((warning,index)=><p className="settings-report-warning" role="status" key={index}>{warning}</p>)}<dl className="cash-report-totals"><div><dt>Recebimentos</dt><dd>{money(cash.totals.receivedCents)}</dd></div><div><dt>Estornos</dt><dd>{money(cash.totals.refundCents)}</dd></div><div><dt>Saldo líquido</dt><dd>{money(cash.totals.netCents)}</dd></div></dl><h3>Por forma de pagamento</h3><div className="cash-report-methods">{cash.totals.byMethod.map(row=><div key={row.method}><strong>{paymentNames[row.method]||'Não informado / legado'}</strong><span>Recebido {money(row.receivedCents)} · Estornado {money(row.refundCents)}</span><span>Líquido <strong>{money(row.netCents)}</strong></span></div>)}</div>{!cash.totals.count&&<p>Nenhum movimento nesse período.</p>}<p className="small-note">Totais incluem todas as páginas. O CSV detalha cada recebimento e estorno; pagamentos antigos sem registro individual aparecem como legado.</p></section>}
  <button type="button" className="button primary full" disabled={busy||invalid} onClick={()=>void generate()}>{busy?<LoaderCircle className="spin" size={18} aria-hidden="true"/>:<Download size={18} aria-hidden="true"/>}{busy?'Gerando relatório…':kind==='cash'?'Exportar caixa completo em CSV':'Exportar atendimentos em CSV'}</button>
  <AnimatedStatus state={busy?'busy':String(count)} className="small-note">{busy?'Buscando os registros do relatório…':count===0?'Nenhum registro encontrado com esses filtros.':count!==null?`${count} ${kind==='cash'?(count===1?'movimento':'movimentos'):(count===1?'atendimento':'atendimentos')} ${count===1?'encontrado':'encontrados'}.`:'Inclui todos os registros encontrados no período e nos filtros escolhidos.'}</AnimatedStatus>
  {kind==='cash'&&<p className="settings-report-policy">Sinais entram no caixa na data do recebimento. Cancelar não estorna valores automaticamente. Pagamentos de um agendamento não viram crédito para outro.</p>}
 </AnimatedDetails>;
}
