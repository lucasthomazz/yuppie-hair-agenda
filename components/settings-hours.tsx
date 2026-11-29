'use client';
import {useState} from 'react';
import {Clock3} from 'lucide-react';
import AnimatedDetails from './animated-details';
import {useSettingsAction} from './settings-action';
import {api,type Settings,type Hours,type Staff} from '../lib/contracts';

type Conflict={id:string;date:string;time:string;client:string;staffId:string;staffName:string};
type HoursPreview={conflicts:Conflict[];conflictCount:number;requiresConfirmation:boolean};
export default function SettingsHours({staff,config,dirty,ready,onChange,onSaved,notify}:{staff:Staff[];config:Settings;dirty:boolean;ready:boolean;onChange:(value:Settings)=>void;onSaved:(value:Settings)=>void;notify:(message:string)=>void}){
 const [target,setTarget]=useState('all'),[preview,setPreview]=useState<HoursPreview|null>(null),[ack,setAck]=useState(false);
 const {busy,error,run}=useSettingsAction(notify);
 const source=target==='all'?config:config.staff[target]||config;
 const hours:Hours={open:source.open,close:source.close,days:source.days,breakStart:source.breakStart,breakEnd:source.breakEnd};
 function change(value:Settings){setPreview(null);setAck(false);onChange(value);}
 function updateHours(next:Hours){change(target==='all'?{...config,...next}:{...config,staff:{...config.staff,[target]:next}});}
 async function save(confirmed:boolean){
  const snapshot=structuredClone(config);
  await run(async()=>{
   await api('settings','POST',{action:'hours',settings:snapshot,confirmConflicts:confirmed});
   onSaved(snapshot);setPreview(null);setAck(false);
  },'Expediente atualizado. Os agendamentos existentes foram preservados.');
 }
 async function review(){
  let result:HoursPreview|undefined;
  const ok=await run(async()=>{result=await api<HoursPreview>('settings','POST',{action:'previewHours',settings:config});});
  if(!ok||!result)return;
  if(result.requiresConfirmation){setPreview(result);setAck(false);}else await save(false);
 }
 return <AnimatedDetails className="settings-group" summary={<><Clock3 size={19} aria-hidden="true"/>Expediente e intervalos</>}>
  <p className="small-note">{config.open}–{config.close} · {config.days.length} dias por semana{dirty?' · alterações não salvas':''}</p>
  <p className="small-note">Alterar o expediente não cancela nem remarca atendimentos já existentes. Os conflitos serão mostrados antes de salvar.</p>
  {!ready&&<p role="status">Carregando expediente…</p>}
  <fieldset className="booking-fields" disabled={busy||!ready}>
   <label>Aplicar expediente a<select value={target} onChange={e=>setTarget(e.target.value)}><option value="all">Padrão do salão</option>{staff.filter(s=>s.active).map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label>
   <div className="week-options">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((label,index)=><label key={label}><input type="checkbox" checked={hours.days.includes(index)} onChange={e=>updateHours({...hours,days:e.target.checked?[...hours.days,index]:hours.days.filter(day=>day!==index)})}/>{label}</label>)}</div>
   <div className="field-grid"><label>Abertura<input type="time" value={hours.open} onChange={e=>updateHours({...hours,open:e.target.value})}/></label><label>Fechamento<input type="time" value={hours.close} onChange={e=>updateHours({...hours,close:e.target.value})}/></label></div>
   <div className="field-grid"><label>Início do intervalo<input type="time" value={hours.breakStart} onChange={e=>updateHours({...hours,breakStart:e.target.value})}/></label><label>Fim do intervalo<input type="time" value={hours.breakEnd} onChange={e=>updateHours({...hours,breakEnd:e.target.value})}/></label></div>
   {target!=='all'&&config.staff[target]&&<button type="button" className="manual-link" onClick={()=>{const next={...config,staff:{...config.staff}};delete next.staff[target];change(next);}}>Usar padrão do salão · salvar para aplicar</button>}
  </fieldset>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {preview?<section className="settings-review-panel" aria-label="Conferir conflitos do novo expediente">
   <h3>{preview.conflictCount} {preview.conflictCount===1?'agendamento precisa':'agendamentos precisam'} de revisão</h3>
   <p>Estes horários ficam fora da nova disponibilidade. Os atendimentos serão mantidos; combine qualquer remarcação com o cliente.</p>
   <ul className="settings-conflict-list">{preview.conflicts.map(row=><li key={row.id}><strong>{row.client}</strong><span>{row.date.split('-').reverse().join('/')} · {row.time} · {row.staffName}</span></li>)}</ul>
   {preview.conflictCount>preview.conflicts.length&&<p>A lista mostra os primeiros {preview.conflicts.length} de {preview.conflictCount} conflitos.</p>}
   <label className="check-row"><input type="checkbox" disabled={busy} checked={ack} onChange={e=>setAck(e.target.checked)}/>Entendo que preciso revisar esses agendamentos e que eles não serão cancelados.</label>
   <button type="button" className="button primary full" disabled={busy||!ack} onClick={()=>void save(true)}>{busy?'Salvando…':'Salvar expediente e manter agendamentos'}</button>
   <button type="button" className="manual-link" disabled={busy} onClick={()=>{setPreview(null);setAck(false);}}>Voltar para ajustar o expediente</button>
  </section>:<button type="button" className="button primary full" disabled={busy||!ready||!dirty} onClick={()=>void review()}>{busy?'Conferindo agendamentos…':'Conferir e salvar disponibilidade'}</button>}
 </AnimatedDetails>;
}
