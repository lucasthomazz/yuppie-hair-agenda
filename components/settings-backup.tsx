'use client';
import {useState} from 'react';
import {Download,Upload} from 'lucide-react';
import AnimatedDetails from './animated-details';
import {useSettingsAction} from './settings-action';
import {api,day,type Settings} from '../lib/contracts';
import {validDate} from '../lib/domain.mjs';

type BackupPreview={appointments:number;staff:number;duplicates:number;payments:number;blocks:number;settings:number;events:number;period?:{from:string;to:string}|null;warnings:string[]};
export function downloadReport(value:string,name:string,type:string){const url=URL.createObjectURL(new Blob([value],{type}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export default function SettingsBackup({onReload,onConfigurationRestored,confirmConfigurationRestore,notify,today=day()}:{onReload:()=>Promise<void>;onConfigurationRestored:(settings?:Settings)=>Promise<void>;confirmConfigurationRestore:()=>boolean;notify:(message:string)=>void;today?:string}){
 const [backup,setBackup]=useState<unknown>(null),[preview,setPreview]=useState<BackupPreview|null>(null),[ack,setAck]=useState(false),[restoreConfiguration,setRestoreConfiguration]=useState(false),[byPeriod,setByPeriod]=useState(false),[from,setFrom]=useState(today.slice(0,4)+'-01-01'),[to,setTo]=useState(today);
 const {busy,error,setError,run}=useSettingsAction(notify);
 const invalid=byPeriod&&(!validDate(from)||!validDate(to)||from>to);
 async function exportBackup(){await run(async()=>{const query=byPeriod?'?'+new URLSearchParams({from,to}):'';const value=await api('backup'+query);downloadReport(JSON.stringify(value),'yuppie-hair-backup-'+(byPeriod?from+'-a-'+to:today)+'.json','application/json');},'Cópia exportada. Guarde em local seguro.');}
 function resetPreview(){setBackup(null);setPreview(null);setAck(false);setError('');}
 return <AnimatedDetails className="settings-group" summary={<>Backup e recuperação</>}>
  <p>Cópia de atendimentos, profissionais, pagamentos e histórico. Acessos, convites, código de gestão e fotografias não fazem parte da cópia. A restauração adiciona registros ausentes e preserva os existentes.</p>
  <p className="small-note">Até 12 MB por arquivo. Para históricos maiores, exporte períodos menores e guarde todos os arquivos. Cada período inclui os pagamentos completos dos atendimentos selecionados.</p>
  <fieldset className="booking-fields" disabled={busy}><label>Conteúdo da cópia<select value={byPeriod?'period':'all'} onChange={e=>setByPeriod(e.target.value==='period')}><option value="all">Todos os registros</option><option value="period">Por período de atendimento</option></select></label>{byPeriod&&<div className="field-grid backup-period-fields"><label>Início do período da cópia<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>Fim do período da cópia<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label></div>}
   {invalid&&<p className="form-error" role="alert">Informe um período válido para exportar.</p>}
   <button type="button" className="manual-link" disabled={busy||invalid} onClick={()=>void exportBackup()}><Download size={18} aria-hidden="true"/>Exportar cópia JSON</button>
   <label className="check-row"><input type="checkbox" checked={restoreConfiguration} onChange={e=>{setRestoreConfiguration(e.target.checked);resetPreview();}}/>Também recuperar expediente e ausências da cópia</label>
   <label className="upload-backup"><Upload size={18} aria-hidden="true"/>Escolher cópia para conferir<input type="file" accept="application/json,.json" onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;resetPreview();void run(async()=>{if(file.size>12*1024*1024)throw new Error('A cópia deve ter até 12 MB.');let value:unknown;try{value=JSON.parse(await file.text());}catch{throw new Error('O arquivo não é uma cópia JSON válida.');}const result=await api<BackupPreview>('backup','POST',{action:'preview',backup:value,restoreConfiguration});setBackup(value);setPreview({...result,warnings:result.warnings||[]});});}}/></label>
  </fieldset>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {preview&&<section className="settings-review-panel" aria-label="Conferir restauração da cópia"><h3>Confira antes de restaurar</h3><p>{preview.period?'Período: '+preview.period.from.split('-').reverse().join('/')+' a '+preview.period.to.split('-').reverse().join('/')+'. ':''}{preview.appointments} atendimentos ausentes · {preview.duplicates} já existentes · {preview.payments} pagamentos · {preview.events} eventos · {preview.blocks} ausências · {preview.settings} expediente a recuperar.</p><p>Cadastros existentes não serão substituídos. Os eventos importados serão identificados no histórico.</p>
   {preview.warnings.length>0&&<><h3>Avisos da cópia</h3><ul>{preview.warnings.map((warning,index)=><li key={index}>{warning}</li>)}</ul><label className="check-row"><input type="checkbox" checked={ack} disabled={busy} onChange={e=>setAck(e.target.checked)}/>Li os avisos e quero recuperar os registros mesmo assim.</label></>}
   <button type="button" className="button primary full" disabled={busy||preview.warnings.length>0&&!ack} onClick={()=>{if(restoreConfiguration&&!confirmConfigurationRestore())return;void run(async()=>{await api('backup','POST',{action:'restore',backup,restoreConfiguration,acknowledgeWarnings:preview.warnings.length>0&&ack});setBackup(null);setPreview(null);setAck(false);},'Registros restaurados.',async()=>{if(restoreConfiguration)await onConfigurationRestored();await onReload();});}}>{busy?'Restaurando…':'Restaurar registros ausentes'}</button>
   <button type="button" className="manual-link" disabled={busy} onClick={resetPreview}>Descartar esta prévia</button>
  </section>}
 </AnimatedDetails>;
}
