'use client';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { CheckCircle2 } from 'lucide-react';

export default function ActionFeedback({message,inline=false}:{message:string;inline?:boolean}) {
    return <AnimatePresence>{message && <m.div key={message} className={inline?'sheet-feedback':'toast'} role="status"
        initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:0.15}}>
        <CheckCircle2 size={19} aria-hidden="true"/><span>{message}</span>
    </m.div>}</AnimatePresence>;
}
