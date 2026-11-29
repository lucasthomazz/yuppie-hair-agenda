'use client';
import {useEffect,useState} from 'react';
import AnimatedDetails from './animated-details';
import {useSettingsAction} from './settings-action';
import {api,day,shift,errorMessage,type Block,type Staff} from '../lib/contracts';
import {validDate} from '../lib/domain.mjs';

type AbsencesReply={blocks:Block[];blocksHasMore:boolean;blocksPage:number;blocksFrom:string;blocksTo:string};
export default function SettingsAbsences({staff,onReload,notify,today=day()}:{staff:Staff[];onReload:()=>Promise<void>;notify:(message:string)=>void;today?:string}){
 const [from,setFrom]=useState(today),[to,setTo]=useState(shift(today,366)),[page,setPage]=useState(0),[rows,setRows]=useState<Block[]>([]),[hasMore,setHasMore]=useState(false),[loading,setLoading]=useState(true),[refresh,setRefresh]=useState(0);
 const [block,setBlock]=useState({date:today,time:'12:00',endTime:'13:00',staffId:'',reason:''});
 const {busy,error,setError,run}=useSettingsAction(notify);
 const invalid=!validDate(from)||!validDate(to)||from>to||(Date.parse(to)-Date.parse(from))/86400000>366;
 useEffect(()=>{
  if(invalid)return;let active=true;
  void api<AbsencesReply>('settings?'+new URLSearchParams({blocksFrom:from,blocksTo:to,blocksPage:String(page)})).then(result=>{if(active){setRows(result.blocks);setHasMore(result.blocksHasMore);setError('');}}).catch(e=>{if(active)setError(errorMessage(e));}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[from,to,page,refresh,invalid,setError]);
 function requestPage(next:number){setLoading(true);setRows([]);setHasMore(false);setPage(next);}
 function changePeriod(value:string,kind:'from'|'to'){const nextFrom=kind==='from'?value:from,nextTo=kind==='to'?value:to;setLoading(validDate(nextFrom)&&validDate(nextTo)&&nextFrom<=nextTo&&(Date.parse(nextTo)-Date.parse(nextFrom))/86400000<=366);setRows([]);setHasMore(false);setPage(0);if(kind==='from')setFrom(value);else setTo(value);}
 async function refreshLists(){setLoading(!invalid);setRefresh(value=>value+1);await onReload();}
 const time=(minutes:number)=>String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 return <AnimatedDetails className="settings-group" summary={<>Pausas, folgas e ausências</>}>
  <form className="booking-fields" onSubmit={event=>{event.preventDefault();void run(async()=>{await api('settings','POST',{action:'block',...block});setBlock(value=>({...value,reason:''}));},'Período bloqueado.',refreshLists);}}><fieldset className="booking-fields" disabled={busy}>
   <label>Profissional da ausência<select value={block.staffId} onChange={e=>setBlock({...block,staffId:e.target.value})}><option value="">Todo o salão</option>{staff.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label>Data da ausência<input type="date" required value={block.date} onChange={e=>setBlock({...block,date:e.target.value})}/></label>
   <div className="field-grid"><label>Início<input type="time" required value={block.time} onChange={e=>setBlock({...block,time:e.target.value})}/></label><label>Fim<input type="time" required value={block.endTime} onChange={e=>setBlock({...block,endTime:e.target.value})}/></label></div>
   <label>Motivo<input required maxLength={200} value={block.reason} onChange={e=>setBlock({...block,reason:e.target.value})} placeholder="Ex.: folga ou compromisso"/></label>
   <button className="button primary" disabled={busy}>{busy?'Salvando…':'Bloquear período'}</button>
  </fieldset></form>
  <h3>Consultar ausências</h3><p className="small-note">Mostrando o período escolhido. Para datas antigas, ajuste o início e o fim.</p>
  <div className="field-grid booking-fields settings-period-filter"><label>De<input type="date" disabled={busy} value={from} onChange={e=>changePeriod(e.target.value,'from')}/></label><label>Até<input type="date" disabled={busy} value={to} onChange={e=>changePeriod(e.target.value,'to')}/></label></div>
  {invalid?<p className="form-error" role="alert">Escolha um período válido de até um ano.</p>:loading?<p role="status">Carregando ausências…</p>:<>{!rows.length&&!error&&<p className="small-note">Nenhuma ausência nesse período.</p>}{rows.map(row=><div className="block-row" key={row.id}><div><strong>{row.date.split('-').reverse().join('/')} · {row.reason}</strong><p>{time(row.start)}–{time(row.end)} · {staff.find(s=>s.id===row.staffId)?.name||'Todo o salão'}</p></div><button type="button" className="text-button" disabled={busy} onClick={()=>void run(async()=>{await api('settings','POST',{action:'unblock',id:row.id});},'Período liberado.',refreshLists)}>Liberar período</button></div>)}</>}
  {error&&<p className="form-error" role="alert">{error}<button type="button" className="text-button" disabled={busy||invalid} onClick={()=>{setLoading(true);setRefresh(value=>value+1);}}>Tentar atualizar</button></p>}
  <nav className="settings-list-navigation" aria-label="Páginas de ausências"><button type="button" disabled={busy||loading||invalid||page===0} onClick={()=>requestPage(page-1)}>Anteriores</button><span>{page+1}</span><button type="button" disabled={busy||loading||invalid||!hasMore} onClick={()=>requestPage(page+1)}>Mais ausências</button></nav>
 </AnimatedDetails>;
}
