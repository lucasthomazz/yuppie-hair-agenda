'use client';
import {money,paymentNames,stateNames,type Lifecycle,type Staff} from '../lib/contracts';
import {formatBrasiliaTimestamp} from '../lib/ui-policy.mjs';
export type Ledger={payments:{id:string;amount:number;method:string;createdAt:string;note:string}[];events:{action:string;createdAt:string;note:string;actor:string}[]};
const actions:Record<string,string>={created:'Agendado',edit:'Editado ou remarcado',state:'Situação alterada',cancel:'Cancelado',pay:'Pagamento registrado',refund:'Estorno registrado',restore:'Agendamento recuperado',anonymized:'Dados pessoais anonimizados'};
function eventNote(event:Ledger['events'][number],staff:Staff[]){
 let parsed;try{parsed=JSON.parse(event.note);}catch{return event.action==='state'?stateNames[event.note as Lifecycle]||'Atualizado':event.note;}
 if(parsed?.kind==='imported-event')return `Evento declarado na cópia: ${actions[parsed.sourceAction]||'Alteração'}. Data de origem: ${formatBrasiliaTimestamp(parsed.sourceCreatedAt)}. Não substitui o registro financeiro.`;
 if(parsed?.kind!=='booking-edit'||!parsed.before||!parsed.after)return 'Registro de atualização';
 const labels:Record<string,string>={date:'Data',time:'Horário',staffId:'Profissional',priceCents:'Valor',duration:'Duração',lifecycle:'Situação',version:'Versão'};
 const display=(key:string,value:unknown)=>key==='priceCents'?money(Number(value)):key==='lifecycle'?stateNames[value as Lifecycle]||String(value):key==='staffId'?staff.find(p=>p.id===value)?.name||'Profissional anterior':String(value);
 return Object.keys(labels).filter(key=>parsed.before[key]!==parsed.after[key]).map(key=>`${labels[key]}: ${display(key,parsed.before[key])} → ${display(key,parsed.after[key])}`).join(' · ');
}
export default function LedgerHistory({ledger,state,error,onRetry,legacy,priceCents,staff}:{ledger:Ledger;state:'idle'|'loading'|'ready'|'error';error:string;onRetry:()=>void;legacy:boolean;priceCents:number;staff:Staff[]}){
 return <section className="service-history" aria-label="Histórico do atendimento"><h3>Pagamentos e alterações</h3>{state==='loading'||state==='idle'?<p role="status">Consultando registros do atendimento…</p>:state==='error'?<div role="alert"><p>{error||'Não foi possível consultar os registros.'}</p><button type="button" className="text-button" onClick={onRetry}>Tentar novamente</button></div>:<>
 <h4>Pagamentos</h4>{ledger.payments.map(p=><div className="block-row" key={p.id}><div><strong>{money(p.amount)} · {paymentNames[p.method]||'Forma registrada'}</strong><p>{formatBrasiliaTimestamp(p.createdAt)}{p.note?' · '+p.note:''}</p></div></div>)}
 {legacy&&<p>Registro anterior ao controle atual de pagamentos: {money(priceCents)}. Origem: histórico legado.</p>}{!legacy&&!ledger.payments.length&&<p>Nenhum pagamento registrado.</p>}
 <h4>Alterações</h4>{ledger.events.map((e,i)=><div className="history-event" key={e.createdAt+'|'+i}><strong>{e.action.startsWith('imported:')?'Importado de cópia':actions[e.action]||'Atendimento atualizado'}</strong><p>{formatBrasiliaTimestamp(e.createdAt)} · conta …{e.actor.slice(-6)}</p>{e.note&&<p>{eventNote(e,staff)}</p>}</div>)}{!ledger.events.length&&<p>Nenhuma alteração adicional registrada.</p>}
 </>}</section>;
}
