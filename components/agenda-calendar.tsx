'use client';
import { useEffect, useId, useRef, useState } from 'react';
import {LayoutGroup,useReducedMotion} from 'motion/react';
import * as m from 'motion/react-m';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, shift, day } from '../lib/contracts';
import { monthDays, shiftMonth, weekDays } from '../lib/calendar.mjs';

const fullDate = (value: string) => new Date(value + 'T12:00:00Z').toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo',
});

export default function AgendaCalendar({ date, allowPast, eventDates, onChange, today = day(), loadEvents=false, staffFilter='all',refreshKey='' }: {
    date: string; allowPast: boolean; eventDates: string[]; today?: string; onChange: (date: string) => void;loadEvents?:boolean;staffFilter?:string;refreshKey?:string;
}) {
    const [monthOpen, setMonthOpen] = useState(false);
    const calendarId=useId();
    const reduce=useReducedMotion();
    const [view, setView] = useState({ selected: date, month: date.slice(0, 7) });
    const month = monthOpen && view.selected === date ? view.month : date.slice(0, 7);
    const visibleDays=monthOpen?monthDays(month):weekDays(date);
    const from=visibleDays[0],to=visibleDays[visibleDays.length-1];
    const [occupancy,setOccupancy]=useState<{key:string;dates:string[]}|null>(null);
    const [occupancyError,setOccupancyError]=useState(false);
    const [retry,setRetry]=useState(0);
    const occupancyKey=from+'|'+to+'|'+staffFilter+'|'+refreshKey;
    useEffect(()=>{
        if(!loadEvents)return;
        const controller=new AbortController();
        void api<{dates:string[]}>('calendar?'+new URLSearchParams({from,to,staff:staffFilter}),'GET',undefined,{signal:controller.signal}).then(result=>{setOccupancy({key:occupancyKey,dates:result.dates});setOccupancyError(false);}).catch(()=>{if(!controller.signal.aborted)setOccupancyError(true);});
        return()=>controller.abort();
    },[from,to,staffFilter,loadEvents,occupancyKey,retry]);
    const monthId = useId();
    const monthTrigger = useRef<HTMLButtonElement>(null);
    const previous = shift(date, -7);
    const previousWeekAllowed = allowPast || weekDays(previous)[6] >= today;
    const previousMonth = shiftMonth(month, -1);
    const previousMonthAllowed = allowPast || month + '-01' > today;
    const title = new Date(month + '-01T12:00:00Z').toLocaleDateString('pt-BR', {
        month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo',
    });
    function pick(value: string, restoreFocus = false) {
        if (!allowPast && value < today) return;
        setView({ selected: value, month: value.slice(0, 7) });
        setMonthOpen(false);
        if (restoreFocus) monthTrigger.current?.focus();
        onChange(value);
    }
    function dateButton(value: string, monthly: boolean) {
        const hasEvents = (occupancy?.key===occupancyKey?occupancy.dates:eventDates).includes(value);
        const selected = value === date;
        return <button key={value} type="button" aria-label={fullDate(value) + (hasEvents ? ', com agendamentos' : '')}
            aria-pressed={selected} aria-current={value === today ? 'date' : undefined}
            disabled={!allowPast && value < today}
            className={'salon-calendar-day' + (selected ? ' selected' : '') + (value === today ? ' is-today' : '') + (monthly && !value.startsWith(month) ? ' outside-month' : '')}
            onClick={() => pick(value, monthly)}>
            {!monthly && <span className="salon-calendar-weekday">{new Date(value + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'America/Sao_Paulo' }).replace('.', '')}</span>}
            <span className="salon-calendar-number">{selected&&<m.i className="calendar-selection" layoutId="selected-day" transition={{duration:reduce?0:0.18}} aria-hidden="true"/>}<b className="calendar-number-text">{Number(value.slice(-2))}</b></span>
            <span className={'salon-calendar-dot' + (hasEvents ? ' has-events' : '')} aria-hidden="true"/>
        </button>;
    }
    return <LayoutGroup id={calendarId}><section className="salon-calendar" aria-label="Calendário da agenda" onKeyDown={event => {
        if (event.key === 'Escape' && monthOpen) {
            event.preventDefault(); event.stopPropagation(); setMonthOpen(false); monthTrigger.current?.focus();
        }
    }}>
        <div className="salon-calendar-toolbar">
            <button type="button" className="salon-calendar-arrow" aria-label={monthOpen ? 'Mês anterior' : 'Semana anterior'}
                disabled={monthOpen ? !previousMonthAllowed : !previousWeekAllowed}
                onClick={() => monthOpen ? setView({ selected: date, month: previousMonth }) : pick(!allowPast && previous < today ? today : previous)}><ChevronLeft size={19} aria-hidden="true"/></button>
            <button ref={monthTrigger} type="button" className="salon-calendar-month-toggle" aria-label={'Escolher data: ' + title}
                aria-expanded={monthOpen} aria-controls={monthId} onClick={() => { if (!monthOpen) setView({ selected: date, month: date.slice(0, 7) }); setMonthOpen(open => !open); }}>
                <CalendarDays size={17} aria-hidden="true"/><span>{title.charAt(0).toUpperCase() + title.slice(1)}</span><ChevronDown size={15} aria-hidden="true"/>
            </button>
            <button type="button" className="salon-calendar-arrow" aria-label={monthOpen ? 'Próximo mês' : 'Próxima semana'}
                onClick={() => monthOpen ? setView({ selected: date, month: shiftMonth(month, 1) }) : pick(shift(date, 7))}><ChevronRight size={19} aria-hidden="true"/></button>
            <button type="button" className="salon-calendar-today" onClick={() => pick(today)}>Hoje</button>
        </div>
        {monthOpen ? <m.div key={'month:'+month} initial={{opacity:0.65}} animate={{opacity:1}} transition={{duration:reduce?0:0.16}} id={monthId} className="salon-calendar-month-view" aria-label={'Dias de ' + title}>
            <div className="salon-calendar-week-labels" aria-hidden="true">{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(label => <span key={label}>{label}</span>)}</div>
            <div className="salon-calendar-month-days">{monthDays(month).map(value => dateButton(value, true))}</div>
        </m.div> : <m.div key={'week:'+weekDays(date)[0]} initial={{opacity:0.65}} animate={{opacity:1}} transition={{duration:reduce?0:0.16}} id={monthId} className="salon-calendar-week" aria-label="Dias da semana selecionada">{weekDays(date).map(value => dateButton(value, false))}</m.div>}
        {loadEvents&&occupancyError&&<p className="small-note" role="status">Não foi possível consultar a ocupação. <button type="button" className="text-button" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button></p>}
    </section></LayoutGroup>;
}
