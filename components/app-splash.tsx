'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import {useReducedMotion} from 'motion/react';

const MAXIMUM_DISPLAY = 4500;

export default function AppSplash({ready,onComplete}:{ready:boolean;onComplete:()=>void}){
    const reduce=useReducedMotion();
    const [leaving,setLeaving]=useState(false);
    useEffect(()=>{
        const limit=setTimeout(()=>setLeaving(true),MAXIMUM_DISPLAY);
        return()=>clearTimeout(limit);
    },[]);
    useEffect(()=>{
        if(!ready)return;
        const timer=setTimeout(()=>setLeaving(true),0);
        return()=>clearTimeout(timer);
    },[ready]);
    useEffect(()=>{
        if(!leaving)return;
        const timer=setTimeout(onComplete,reduce?0:180);
        return()=>clearTimeout(timer);
    },[leaving,onComplete,reduce]);
    return <div className={'app-splash'+(leaving?' is-leaving':'')} role="status" aria-label="Abrindo Yuppie Hair">
        <Image unoptimized className="app-splash-logo" src="/brand/yuppie-hair-splash.svg" alt="Yuppie Hair" width={134} height={83} fetchPriority="high" draggable={false}/>
    </div>;
}
