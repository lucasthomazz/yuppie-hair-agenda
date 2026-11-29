'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Archive,LockKeyhole,Plus} from 'lucide-react';
import {AnimatePresence} from 'motion/react';
import AnimatedDetails from './animated-details';
import {AnimatedStatus,MotionRecord} from './motion-scenes';
import Sheet from './sheet';
import SheetPresence from './sheet-presence';
import ManagementCode from './management-code';
import SalonRecords from './salon-records';
import SettingsHours from './settings-hours';
import SettingsAbsences from './settings-absences';
import SettingsTeam,{type SalonMember} from './settings-team';
import SettingsBackup from './settings-backup';
import PrivacySettings from './privacy-settings';
import {SettingsActionScope,useSettingsAction} from './settings-action';
import {api,errorMessage,day,type Staff,type Settings} from '../lib/contracts';

type SettingsReply={settings:Settings;members:SalonMember[];actor:string};
const defaults:Settings={open:'09:00',close:'19:00',days:[1,2,3,4,5,6],breakStart:'',breakEnd:'',staff:{}};
type Props={staff:Staff[];onReload:()=>Promise<void>;onLock:(force?:boolean)=>Promise<void>;notify:(message:string)=>void;initialDraft?:Settings|null;onDraftChange?:(draft:Settings|null)=>void;onDirtyChange?:(dirty:boolean)=>void;today?:string};

export default function SalonSettings(props:Props){return <SettingsActionScope><SalonSettingsContent {...props}/></SettingsActionScope>;}

function SalonSettingsContent({staff,onReload,onLock,notify,initialDraft,onDraftChange,onDirtyChange,today=day()}:Props){
 const [config,setConfig]=useState<Settings>(defaults),[savedConfig,setSavedConfig]=useState<Settings>(defaults),[ready,setReady]=useState(false),[members,setMembers]=useState<SalonMember[]>([]),[actor,setActor]=useState(''),[person,setPerson]=useState<Staff|null>(null);
 const [loadError,setLoadError]=useState(''),[lockBusy,setLockBusy]=useState(false);
 const draftAtMount=useRef(initialDraft);
 const errorRef=useRef<HTMLParagraphElement>(null);
 const {busy,error,setError,run}=useSettingsAction(notify);
 const dirty=JSON.stringify(config)!==JSON.stringify(savedConfig);
 useEffect(()=>{if(error&&!person){errorRef.current?.focus();errorRef.current?.scrollIntoView({block:'nearest'});}},[error,person]);
 useEffect(()=>{if(!ready)return;onDraftChange?.(dirty?config:null);onDirtyChange?.(dirty);},[ready,dirty,config,onDraftChange,onDirtyChange]);
 useEffect(()=>{if(!dirty)return;const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 const acceptReply=useCallback((result:SettingsReply,readHours:boolean)=>{
  setMembers(result.members);setActor(result.actor);setLoadError('');
  if(readHours){setConfig(result.settings);setSavedConfig(result.settings);setReady(true);}
 },[]);
 const load=useCallback(async(readHours=false)=>{acceptReply(await api<SettingsReply>('settings'),readHours);},[acceptReply]);
 useEffect(()=>{
  let active=true;
  void api<SettingsReply>('settings').then(result=>{if(active){acceptReply(result,true);if(draftAtMount.current)setConfig(draftAtMount.current);}}).catch(e=>{if(active)setLoadError(errorMessage(e));});
  return()=>{active=false;};
 },[acceptReply]);
 async function refresh(){await Promise.all([load(),onReload()]);}
 async function requestLock(){
  if(lockBusy||busy)return;
  setLockBusy(true);setError('');try{await onLock();}catch(e){setError(errorMessage(e));}finally{setLockBusy(false);}
 }
 function closeProfessional(){
  if(busy||!person)return;
  const original=staff.find(row=>row.id===person.id);
  const changed=original?['name','specialty','color'].some(key=>person[key as keyof Staff]!==original[key as keyof Staff]):Boolean(person.name||person.specialty);
  if(changed&&!window.confirm('Fechar sem salvar este profissional?'))return;
  setPerson(null);setError('');
 }
 return <>
  <AnimatedStatus state={busy?'busy':'idle'} className="settings-operation-status">{busy?'Processando solicitação…':''}</AnimatedStatus>
  <div className="page-intro"><div><h1>Seu salão<span className="soft-dot">.</span></h1><p className="subtitle">Equipe, disponibilidade e segurança.</p></div><button type="button" className="icon-button" aria-label="Bloquear gestão" disabled={busy||lockBusy} onClick={()=>void requestLock()}><LockKeyhole size={20} aria-hidden="true"/></button></div>
  {dirty&&<p className="settings-draft-note" role="status">Há alterações de expediente não salvas. O rascunho fica disponível nesta sessão, mesmo se a gestão for bloqueada.</p>}
  {loadError&&<p className="form-error" role="alert">{loadError}<button type="button" className="text-button" onClick={()=>void load(true).catch(e=>setLoadError(errorMessage(e)))}>Tentar carregar configurações</button></p>}
  {error&&!person&&<p ref={errorRef} tabIndex={-1} className="form-error persistent-error" role="alert">{error}</p>}
  <section className="catalog-section"><div className="section-top"><h2>Profissionais</h2><button type="button" className="text-button" disabled={busy} onClick={()=>{setError('');setPerson({id:'',name:'',specialty:'',active:1,color:'#50148C'});}}><Plus size={17} aria-hidden="true"/>Adicionar</button></div>
   <AnimatePresence initial={false}>{staff.filter(row=>row.active).map(row=><MotionRecord as="div" key={row.id} revision={row.name+'|'+row.specialty+'|'+row.color}><button type="button" className="catalog-row" disabled={busy} onClick={()=>{setError('');setPerson(row);}}><span className="avatar" style={{background:row.color+'20',color:row.color}}>{row.name.slice(0,1)}</span><div><strong>{row.name}</strong><p>{row.specialty||'Profissional do salão'}</p></div></button></MotionRecord>)}</AnimatePresence>
   {!staff.some(row=>row.active)&&<p>Cadastre quem realiza os atendimentos.</p>}
   {staff.some(row=>!row.active)&&<AnimatedDetails summary={<>Profissionais arquivados</>}>{staff.filter(row=>!row.active).map(row=><button type="button" className="manual-link" disabled={busy} key={row.id} onClick={()=>void run(async()=>{await api('catalog','POST',{...row,kind:'staff'});},'Profissional reativado.',refresh)}>{row.name} · Reativar</button>)}</AnimatedDetails>}
  </section>
  <SettingsHours staff={staff} config={config} dirty={dirty} ready={ready} onChange={setConfig} onSaved={value=>{setConfig(value);setSavedConfig(value);onDraftChange?.(null);onDirtyChange?.(false);}} notify={notify}/>
  <SettingsAbsences today={today} staff={staff} onReload={onReload} notify={notify}/>
  <SettingsTeam staff={staff} members={members} actor={actor} onReload={refresh} notify={notify}/>
  <SalonRecords today={today} staff={staff} notify={notify}/>
  <ManagementCode onChanged={async()=>{notify('Código alterado. Desbloqueie com o novo código.');await onLock(true);}}/>
  <SettingsBackup today={today} onReload={refresh} confirmConfigurationRestore={()=>!dirty||window.confirm('A cópia pode recuperar outro expediente. Descartar o rascunho de expediente não salvo e continuar?')} onConfigurationRestored={()=>load(true)} notify={notify}/>
  <PrivacySettings/>
  <p className="small-note">Gestão: 15 minutos de inatividade, no máximo 1 hora. Bloqueie pelo cadeado no topo ao terminar. O código não é armazenado no navegador.</p>
  <SheetPresence>{person&&<Sheet key="professional" title={person.id?'Editar profissional':'Novo profissional'} onClose={closeProfessional}><form className="booking-fields" onSubmit={event=>{event.preventDefault();void run(async()=>{await api('catalog','POST',{kind:'staff',...(person.id?{id:person.id}:{}),name:person.name,specialty:person.specialty,color:person.color});setPerson(null);},'Profissional salvo.',refresh);}}><fieldset className="booking-fields" disabled={busy}>
   <label>Nome<input required maxLength={80} value={person.name} onChange={e=>setPerson({...person,name:e.target.value})}/></label><label>Especialidade opcional<input maxLength={80} value={person.specialty} onChange={e=>setPerson({...person,specialty:e.target.value})}/></label><label>Cor do profissional<input type="color" value={person.color} onChange={e=>setPerson({...person,color:e.target.value})}/></label>
   {error&&<p className="form-error" role="alert">{error}</p>}<button className="button primary full" disabled={busy}>{busy?'Salvando…':'Salvar profissional'}</button>
   {person.id&&<button type="button" className="manual-link danger-text" disabled={busy} onClick={()=>{if(!window.confirm('Arquivar '+person.name+'? Os atendimentos existentes serão preservados.'))return;void run(async()=>{await api('catalog','DELETE',{kind:'staff',id:person.id});setPerson(null);},'Profissional arquivado.',refresh);}}><Archive size={17} aria-hidden="true"/>Arquivar profissional</button>}
  </fieldset></form></Sheet>}</SheetPresence>
 </>;
}
