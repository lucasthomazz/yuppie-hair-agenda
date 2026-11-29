'use client';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { positionPanel } from '../lib/floating-panel.mjs';

export default function FloatingPopover({label,trigger,triggerClassName='',panelClassName='',disabled=false,width=320,maxHeight=320,align='end',children}:{
 label:string;trigger:ReactNode;triggerClassName?:string;panelClassName?:string;disabled?:boolean;width?:number|'trigger';maxHeight?:number;align?:'start'|'end';children:(close:()=>void,open:boolean)=>ReactNode;
}){
 const id=useId(),button=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null);const [open,setOpen]=useState(false);
 const position=useCallback(()=>{
  const anchor=button.current,content=panel.current;if(!anchor||!content||!content.matches(':popover-open'))return;
  const rect=anchor.getBoundingClientRect(),view=window.visualViewport;const viewport={left:view?.offsetLeft||0,top:view?.offsetTop||0,width:view?.width||window.innerWidth,height:view?.height||window.innerHeight};
  content.style.width=Math.min(width==='trigger'?rect.width:width,viewport.width-24)+'px';content.style.maxHeight='none';
  const result=positionPanel(rect,width==='trigger'?rect.width:width,Math.min(content.scrollHeight+2,maxHeight),viewport,align);
  Object.assign(content.style,{left:result.left+'px',top:result.top+'px',width:result.width+'px',maxHeight:result.maxHeight+'px'});content.dataset.side=result.side;
 },[width,maxHeight,align]);
 const close=useCallback(()=>{const content=document.getElementById(id);if(content?.matches(':popover-open'))content.hidePopover();document.getElementById(id+'-trigger')?.focus({preventScroll:true});},[id]);
 useEffect(()=>{
  if(!open)return;
  const onScroll=(event:Event)=>{if(event.target instanceof Node&&panel.current?.contains(event.target))return;panel.current?.hidePopover();};
  const observer=new ResizeObserver(position);if(panel.current)observer.observe(panel.current);
  window.addEventListener('resize',position);window.visualViewport?.addEventListener('resize',position);window.addEventListener('scroll',onScroll,true);
  return()=>{observer.disconnect();window.removeEventListener('resize',position);window.visualViewport?.removeEventListener('resize',position);window.removeEventListener('scroll',onScroll,true);};
 },[open,position]);
 return <><button ref={button} id={id+'-trigger'} type="button" className={triggerClassName} disabled={disabled} popoverTarget={id} aria-label={label} aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={event=>{
  event.preventDefault();
  if(panel.current?.matches(':popover-open')){close();return;}
  panel.current?.showPopover();position();panel.current?.focus({preventScroll:true});
 }}>{trigger}</button><div ref={panel} id={id} popover="auto" role="dialog" aria-label={label} tabIndex={-1} className={'salon-popover '+panelClassName} onToggle={()=>setOpen(Boolean(panel.current?.matches(':popover-open')))} onKeyDownCapture={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}}}>{children(close,open)}</div></>;
}
