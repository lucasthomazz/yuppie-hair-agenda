'use client';
import { useId } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { Staff } from '../lib/contracts';
import FloatingPopover from './floating-popover';
export default function EditProfessionalPicker({staff,value,disabled,onChange}:{staff:Staff[];value:string;disabled:boolean;onChange:(value:string)=>void}){
 const id=useId();const selected=staff.find(person=>person.id===value);
 return <div className="edit-professional-field"><span id={id}>Profissional</span><FloatingPopover label={`Escolher profissional: ${selected?.name??'Nenhum selecionado'}`} disabled={disabled} triggerClassName="salon-professional-trigger" width="trigger" align="start" trigger={<><span>{selected?.name??'Selecione o profissional'}</span><ChevronDown size={18} aria-hidden="true"/></>}>{close=><>{staff.map(person=><button key={person.id} className="floating-professional-option" type="button" disabled={disabled} aria-pressed={person.id===value} onClick={()=>{if(person.id!==value)onChange(person.id);close();}}><span>{person.name}</span>{person.id===value&&<Check size={17} aria-hidden="true"/>}</button>)}{!staff.length&&<p>Nenhum profissional ativo.</p>}</>}</FloatingPopover></div>;
}
