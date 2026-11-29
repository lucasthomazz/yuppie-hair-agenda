'use client';
import {useState} from 'react';
import {Download,ShieldCheck} from 'lucide-react';
import AnimatedDetails from './animated-details';
import {api,errorMessage,longDate} from '../lib/contracts';
type RecordChoice={id:string;date:string;time:string;client:string;lifecycle:string;status:string;version:number;anonymized:boolean;canAnonymize:boolean};
type SearchResult={records:RecordChoice[];page:number;hasMore:boolean};
export default function PrivacySettings(){
 const [query,setQuery]=useState(''),[exact,setExact]=useState(false),[result,setResult]=useState<SearchResult|null>(null),[selected,setSelected]=useState<string[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[ack,setAck]=useState(false),[confirmation,setConfirmation]=useState('');
 const chosen=result?.records.filter(row=>selected.includes(row.id))||[];
 const canRemove=chosen.length>0&&chosen.every(row=>row.canAnonymize);
 async function search(page=0){setBusy(true);setError('');setMessage('');try{const data=await api<SearchResult>('privacy','POST',{action:'search',query:query.trim(),exact,page});setResult(data);setSelected([]);setAck(false);setConfirmation('');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
 async function exportSelected(){if(!chosen.length)return;setBusy(true);setError('');try{const document=await api<Record<string,unknown>>('privacy?ids='+encodeURIComponent(chosen.map(row=>row.id).join(',')));const url=URL.createObjectURL(new Blob([JSON.stringify(document,null,2)],{type:'application/json;charset=utf-8'}));const anchor=window.document.createElement('a');anchor.href=url;anchor.download='registros-selecionados.json';window.document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Arquivo preparado. Guarde e compartilhe somente com quem pode acessar esses dados.');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
 async function anonymize(){if(!canRemove||!ack||confirmation!=='ANONIMIZAR')return;setBusy(true);setError('');try{const response=await api<{count:number}>('privacy','POST',{action:'anonymize',records:chosen.map(({id,version})=>({id,version})),confirmation});await search(result?.page||0);setMessage(`${response.count} registro(s) anonimizado(s). Valores, datas e lançamentos financeiros foram preservados.`);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
 return <AnimatedDetails className="settings-group" summary={<><ShieldCheck size={19}/> Dados dos clientes</>}>
  <p>Consulte os registros de uma pessoa, exporte uma cópia ou remova seus dados pessoais dos atendimentos encerrados.</p>
  <p className="small-note">Os dados permanecem no salão até o responsável anonimizar os registros. Não há exclusão automática. <a href="/privacidade" target="_blank" rel="noreferrer">Como os dados são tratados</a>.</p>
  <form className="booking-fields" onSubmit={e=>{e.preventDefault();void search();}}>
   <label>Nome do cliente<input value={query} onChange={e=>{setQuery(e.target.value);setResult(null);setSelected([]);setAck(false);setConfirmation('');}} minLength={2} maxLength={100} required autoComplete="off" disabled={busy} placeholder="Digite pelo menos duas letras"/></label>
   <label className="check-row"><input type="checkbox" checked={exact} disabled={busy} onChange={e=>{setExact(e.target.checked);setResult(null);setSelected([]);setAck(false);setConfirmation('');}}/>Buscar o nome exatamente como foi cadastrado</label>
   <button className="button secondary full" disabled={busy||query.trim().length<2}>Buscar registros</button>
  </form>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {message&&<p className="small-note" role="status">{message}</p>}
  {busy&&<p role="status">Processando solicitação…</p>}
  {result&&<>
   {!result.records.length?<p>Nenhum registro encontrado para essa busca.</p>:<fieldset disabled={busy}><legend>Selecione os registros corretos ({selected.length} de até 20)</legend>{result.records.map(row=><label className="block-row check-row" key={row.id}><input type="checkbox" checked={selected.includes(row.id)} onChange={e=>{setSelected(ids=>e.target.checked?[...ids,row.id]:ids.filter(id=>id!==row.id));setAck(false);setConfirmation('');}}/><span><strong>{row.client}</strong><span className="small-note">{longDate(row.date)} de {row.date.slice(0,4)} · {row.time}</span><span className="small-note">{row.anonymized?'Dados já anonimizados':row.canAnonymize?'Encerrado · pode anonimizar':'Em aberto · apenas exportação'}</span></span></label>)}</fieldset>}
   <div className="pagination"><button type="button" disabled={busy||result.page===0} onClick={()=>void search(result.page-1)}>Anterior</button><button type="button" disabled={busy||!result.hasMore} onClick={()=>void search(result.page+1)}>Próximos registros</button></div>
   <button type="button" className="button secondary full" disabled={busy||!chosen.length} onClick={()=>void exportSelected()}><Download size={17}/> Exportar selecionados em JSON</button>
   {chosen.length>0&&<div className="booking-fields"><p className="small-note">A anonimização é permanente: remove nome, contato, responsável, descrição livre, motivo do cancelamento e notas associadas. Mantém valores, métodos de pagamento, datas e o registro de quem operou o sistema. Cópias e arquivos exportados anteriormente não são alterados.</p>
    {!canRemove?<p className="small-note">Selecione somente atendimentos encerrados e ainda não anonimizados para continuar.</p>:<><label className="check-row"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} disabled={busy}/>Conferi os registros e entendo que esta remoção não pode ser desfeita.</label><label>Digite ANONIMIZAR para confirmar<input value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off" spellCheck={false} disabled={busy}/></label><button type="button" className="button secondary full danger-text" disabled={busy||!ack||confirmation!=='ANONIMIZAR'} onClick={()=>void anonymize()}>Anonimizar dados pessoais selecionados</button></>}
   </div>}
  </>}
 </AnimatedDetails>;
}
