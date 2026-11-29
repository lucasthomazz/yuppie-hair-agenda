'use client';
import { Camera, FileText, CalendarDays, Check } from 'lucide-react';
import * as m from 'motion/react-m';
import { useReducedMotion } from 'motion/react';

export type ComandaStage='capture'|'review'|'booked';
export default function ComandaProgress({stage}:{stage:ComandaStage}) {
    const reduce=useReducedMotion();
    const current=stage==='booked'?2:stage==='review'?1:0;
    return <ol className="comanda-flow" aria-label="Etapas do agendamento">
        {[{label:'Foto',Icon:Camera},{label:'Conferência',Icon:FileText},{label:'Agendamento',Icon:CalendarDays}].map(({label,Icon},index)=><li key={label}
            aria-current={current===index?'step':undefined} data-complete={index<current||stage==='booked'||undefined}>
            <m.span animate={{scale:!reduce&&current===index?1.04:1}} transition={{duration:reduce?0:0.18}}>
                {index<current||stage==='booked'?<Check size={23} aria-hidden="true"/>:<Icon size={23} aria-hidden="true"/>}
            </m.span><strong>{label}</strong>
        </li>)}
    </ol>;
}
