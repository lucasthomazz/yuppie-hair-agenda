'use client';
import { useId } from 'react';
import FloatingPopover from './floating-popover';
import { CalendarDays, Search, Users, Filter, ChevronRight, Check } from 'lucide-react';
import AgendaCalendar from './agenda-calendar';
import { Staff } from '../lib/contracts';

export const historySituations=[['all','Todas as situações'],['outstanding','Com saldo a receber'],['completed','Concluídos'],['cancelled','Cancelados'],['no_show','Não compareceram']];
export default function HistoryControls({date,today,staff,person,state,search,onDate,onPerson,onState,onSearch}:{date:string;today:string;staff:Staff[];person:string;state:string;search:string;onDate:(date:string)=>void;onPerson:(value:string)=>void;onState:(value:string)=>void;onSearch:(value:string)=>void}){
 const id=useId();
 const dt=new Date(date+'T12:00:00Z');const weekday=new Intl.DateTimeFormat('pt-BR',{weekday:'short',timeZone:'UTC'}).format(dt).replace('.','');const fullDate=new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(dt);
 const selectedPerson=person==='all'?'Todos os profissionais':staff.find(s=>s.id===person)?.name||'Profissional';const selectedState=historySituations.find(([value])=>value===state)?.[1]||'Todas as situações';
 return <section className="history-controls" aria-label="Buscar e filtrar histórico"><header><h1>Histórico<span className="soft-dot">.</span></h1><p>Consulte os atendimentos de cada dia.</p></header>
 <FloatingPopover label="Escolher dia do histórico" triggerClassName="history-floating-date" panelClassName="salon-calendar-popover" width={360} maxHeight={460} trigger={<><CalendarDays size={24} aria-hidden="true"/><span><small>{weekday},</small><strong>{fullDate}</strong></span><ChevronRight size={20} aria-hidden="true"/></>}>{close=><AgendaCalendar allowPast today={today} date={date} eventDates={[]} onChange={value=>{onDate(value);close();}}/>}</FloatingPopover>
 <label className="search history-search"><Search size={20} aria-hidden="true"/><input aria-label="Buscar no histórico" placeholder="Buscar no histórico" value={search} onChange={e=>onSearch(e.target.value)}/></label>
 <div className="history-filter-buttons"><FloatingPopover label="Filtrar equipe do histórico" triggerClassName="history-filter-trigger" width={300} align="start" trigger={<><Users size={20} aria-hidden="true"/><strong>Equipe</strong><ChevronRight size={18} aria-hidden="true"/></>}>{close=><fieldset><legend>Profissional do histórico</legend>{[{id:'all',name:'Todos os profissionais',active:1},...staff].map(s=><label className="floating-choice" key={s.id} onClick={()=>{if(person===s.id)close();}}><input type="radio" name={id+'team'} checked={person===s.id} onChange={()=>{onPerson(s.id);close();}}/><span>{s.name}{s.active?'':' (arquivado)'}</span>{person===s.id&&<Check size={16} aria-hidden="true"/>}</label>)}</fieldset>}</FloatingPopover>
 <FloatingPopover label="Filtrar situação do histórico" triggerClassName="history-filter-trigger" width={280} trigger={<><Filter size={20} aria-hidden="true"/><strong>Situação</strong><ChevronRight size={18} aria-hidden="true"/></>}>{close=><fieldset><legend>Situação do histórico</legend>{historySituations.map(([value,label])=><label className="floating-choice" key={value} onClick={()=>{if(state===value)close();}}><input type="radio" name={id+'state'} checked={state===value} onChange={()=>{onState(value);close();}}/><span>{label}</span>{state===value&&<Check size={16} aria-hidden="true"/>}</label>)}</fieldset>}</FloatingPopover></div>
 <p className="history-filter-caption" aria-live="polite">{selectedPerson} · {selectedState}</p><h2 className="history-records-title">Registros de {new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'long',timeZone:'UTC'}).format(dt)}</h2>
 </section>;
}
