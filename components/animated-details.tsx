'use client';
import { useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';

export default function AnimatedDetails({summary,children,className=''}:{summary:ReactNode;children:ReactNode;className?:string}) {
    const [expanded,setExpanded]=useState(false);
    const [settling,setSettling]=useState(false);
    const reduce=useReducedMotion();
    return <details className={'animated-details '+className} open={expanded||settling}>
        <summary aria-expanded={expanded} onClick={event=>{
            event.preventDefault();
            setSettling(!reduce);
            setExpanded(value=>!value);
        }}>{summary}</summary>
        <m.div className="animated-details-content" initial={false} inert={!expanded} aria-hidden={!expanded}
            animate={{height:expanded?'auto':0,opacity:expanded?1:0}}
            transition={{duration:reduce?0:0.2,ease:[0.2,0.7,0.2,1]}}
            onAnimationComplete={()=>setSettling(false)}>{children}</m.div>
    </details>;
}
