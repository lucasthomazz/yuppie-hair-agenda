'use client';

import { useId, type ReactNode } from 'react';
import FloatingPopover from './floating-popover';
import { ChevronDown, Search, Users } from 'lucide-react';
import type { Staff } from '../lib/contracts';

export default function AgendaFilters({ staff, value, onChange, search, onSearch, summary }: {
    staff: Staff[];
    value: string;
    onChange: (value: string) => void;
    search: string;
    onSearch: (value: string) => void;
    summary: ReactNode;
}) {
    const panelId = useId();
    const selectedName = value === 'all' ? 'Equipe' : staff.find(person => person.id === value)?.name ?? 'Equipe';
    const options = [{ id: 'all', name: 'Toda a equipe' }, ...staff
        .filter(person => person.active || person.id === value)
        .map(person => ({ id: person.id, name: person.name + (!person.active ? ' (arquivado)' : '') }))];

    return <section className="agenda-search-panel" aria-label="Buscar e filtrar agenda">
        <div className="agenda-filter-bar">
            <label className="search agenda-search">
                <Search size={19} aria-hidden="true"/>
                <input aria-label="Buscar na agenda" value={search} onChange={event => onSearch(event.target.value)} placeholder="Buscar atendimento"/>
            </label>
            <FloatingPopover label={`Filtrar por profissional: ${value === 'all' ? 'Toda a equipe' : selectedName}`} triggerClassName="agenda-team-toggle" width={300} trigger={<><Users size={19} aria-hidden="true"/><span>{selectedName}</span><ChevronDown size={17} aria-hidden="true"/></>}>{close=><fieldset><legend>Profissional</legend>{options.map(person=><label key={person.id} className="floating-choice" onClick={()=>{if(person.id===value)close();}}><input type="radio" name={panelId} checked={person.id===value} onChange={()=>{onChange(person.id);close();}}/><span>{person.name}</span></label>)}</fieldset>}</FloatingPopover>
        </div>
        <p className="agenda-inline-summary" aria-live="polite">{summary}</p>
    </section>;
}
