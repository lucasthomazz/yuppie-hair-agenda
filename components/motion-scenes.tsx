'use client';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { animate, useAnimate, useIsPresent, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';

export function PageTransition({view,children}:{view:string;children:ReactNode}) {
    const [scope]=useAnimate<HTMLDivElement>();
    const reduce=useReducedMotion();
    useEffect(()=>{
        if(!scope.current)return;
        const control=animate(scope.current,{opacity:reduce?1:[0.65,1]},{duration:reduce?0:0.16});
        return()=>control.stop();
    },[scope,view,reduce]);
    return <div ref={scope} className="page-motion">{children}</div>;
}

export function ResultTransition({date,filterKey,children}:{date:string;filterKey:string;children:ReactNode}) {
    const [scope]=useAnimate<HTMLDivElement>();
    const previous=useRef({date,filterKey});
    const reduce=useReducedMotion();
    useEffect(()=>{
        const last=previous.current;
        previous.current={date,filterKey};
        if(!scope.current)return;
        if(reduce){
            const reset=animate(scope.current,{opacity:1,x:0},{duration:0});
            return()=>reset.stop();
        }
        if(last.date===date && last.filterKey===filterKey)return;
        const direction=last.date===date?0:date>last.date?1:-1;
        const control=animate(scope.current,{opacity:[0.65,1],x:[direction*14,0]},{duration:0.2,ease:'easeOut'});
        return()=>control.stop();
    },[date,filterKey,reduce,scope]);
    return <div ref={scope} className="results-motion">{children}</div>;
}

export function MotionRecord({children,as='li',className,label,revision,index}:{children:ReactNode;as?:'li'|'section'|'div';className?:string;label?:string;revision?:string;index?:number}) {
    const present=useIsPresent();
    const reduce=useReducedMotion();
    const scope=useRef<HTMLElement|null>(null);
    const setNode=useCallback((node:HTMLElement|null)=>{scope.current=node;},[]);
    const previous=useRef(revision);
    useEffect(()=>{
        const changed=previous.current!==revision;
        previous.current=revision;
        const target=scope.current?.querySelector('button');
        if(!target)return;
        if(reduce){if(revision!==undefined)target.style.removeProperty('background-color');return;}
        if(!changed)return;
        let cancelled=false;
        const background=getComputedStyle(target).backgroundColor;
        const control=animate(target,{backgroundColor:['#eee5f7',background]},{duration:0.45});
        void control.then(()=>{if(!cancelled)target.style.removeProperty('background-color');});
        return()=>{cancelled=true;control.stop();target.style.removeProperty('background-color');};
    },[revision,reduce,scope]);
    const Tag=as==='section'?m.section:as==='div'?m.div:m.li;
    return <Tag ref={setNode} layout={reduce?false:'position'} className={className} aria-label={label} inert={!present} aria-hidden={!present||undefined}
        initial={{opacity:reduce?1:0,y:reduce||index===undefined?0:8}} animate={{opacity:1,y:0,height:'auto'}} exit={{opacity:0,y:0,height:0}}
        transition={{duration:reduce?0:0.2,ease:'easeOut',opacity:{delay:reduce||!present||index===undefined?0:Math.min(index,3)*0.025},y:{delay:reduce||!present||index===undefined?0:Math.min(index,3)*0.025}}} style={!present?{overflow:'hidden',pointerEvents:'none'}:undefined}>{children}</Tag>;
}

export function AnimatedStatus({state,children,className='',alert=false}:{state:string;children:ReactNode;className?:string;alert?:boolean}) {
    const reduce=useReducedMotion();
    return <m.p key={state} data-motion-status className={className} role={alert?'alert':'status'} initial={{opacity:0}} animate={{opacity:1}}
        transition={{duration:reduce?0:0.15}}>{children}</m.p>;
}

export function AnimatedTag({value,className,children}:{value:string;className:string;children:ReactNode}) {
    const reduce=useReducedMotion();
    return <m.span key={value} className={className} initial={{opacity:0.6}} animate={{opacity:1}} transition={{duration:reduce?0:0.18}}>{children}</m.span>;
}
