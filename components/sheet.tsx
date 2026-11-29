'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { X } from 'lucide-react';
import { animate, useMotionValue, usePresence, useReducedMotion, type AnimationPlaybackControls } from 'motion/react';
import * as m from 'motion/react-m';
import { dismissSheetGesture } from '../lib/sheet-gesture.mjs';
import {waitForModalExit,releaseSheetGesture} from '../lib/modal-exit.mjs';

export default function Sheet({ title, children, onClose, className = '', swipeDismiss = false, headerActions }: {
    title: string;
    children: React.ReactNode;
    onClose: () => void;
    className?: string;
    swipeDismiss?: boolean;
    headerActions?: React.ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const initialSwipeDismiss = useRef(swipeDismiss);
    const gesture = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
    const suppressClick = useRef(false);
    const offset = useMotionValue(0);
    const opacity = useMotionValue(1);
    const [present,remove] = usePresence();
    const removeRef=useRef(remove);
    const snapBack=useRef<AnimationPlaybackControls|null>(null);
    const reduce = useReducedMotion();
    const [dragging, setDragging] = useState(false);
    useEffect(()=>{removeRef.current=remove;},[remove]);
    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const dialog = ref.current;
        dialog?.showModal();
        // Initial focus belongs to the dialog, not its full-width drag control.
        if (initialSwipeDismiss.current) dialog?.focus({ preventScroll: true });
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { snapBack.current?.stop(); dialog?.close(); document.body.style.overflow = overflow; if(previous?.isConnected)previous.focus({preventScroll:true}); };
    }, []);
    useEffect(()=>{
        const dialog=ref.current;
        if(present && dialog && !dialog.open)dialog.showModal();
        if(present && dialog && !dialog.contains(document.activeElement))dialog.focus({preventScroll:true});
    },[title,present]);
    useEffect(()=>{
        snapBack.current?.stop();
        snapBack.current=null;
        if(present){
            if(reduce){offset.set(0);opacity.set(1);return;}
            offset.set(24);opacity.set(0);
        }
        const slide=animate(offset,present?0:Math.max(56,offset.get()+32),{duration:reduce?0:present?0.26:0.2,ease:[0.2,0.7,0.2,1]});
        const fade=animate(opacity,present?1:0,{duration:reduce?0:0.18});
        const cancelRelease=!present?waitForModalExit(slide.finished,()=>{
            // close() releases the browser's native modal input lock even if
            // React presence cleanup or the animation is delayed/interrupted.
            if(ref.current?.open)ref.current.close();
            removeRef.current?.();
        }):undefined;
        return()=>{cancelRelease?.();slide.stop();fade.stop();};
    },[present,reduce,offset,opacity]);
    function resetGesture() {
        setDragging(false);
        releaseSheetGesture(gesture,present,()=>{
            snapBack.current?.stop();
            snapBack.current=animate(offset,0,{duration:reduce?0:0.18,ease:'easeOut'});
        });
    }
    function startGesture(event: PointerEvent<HTMLDivElement>) {
        if (!present || !event.isPrimary || event.button !== 0 || (event.target as HTMLElement).closest('button:not(.sheet-grab)')) return;
        snapBack.current?.stop();
        offset.stop();
        suppressClick.current = false;
        gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
        (event.target as Element).setPointerCapture(event.pointerId);
        setDragging(true);
    }
    function moveGesture(event: PointerEvent<HTMLDivElement>) {
        const start = gesture.current;
        if (!start || start.id !== event.pointerId) return;
        const deltaX = event.clientX - start.x;
        const deltaY = event.clientY - start.y;
        if (Math.abs(deltaX) + Math.abs(deltaY) > 6) suppressClick.current = true;
        offset.set(deltaY > Math.abs(deltaX) ? deltaY : 0);
    }
    function endGesture(event: PointerEvent<HTMLDivElement>) {
        const start = gesture.current;
        if (!start || start.id !== event.pointerId) return;
        const deltaX = event.clientX - start.x;
        const deltaY = event.clientY - start.y;
        const dismiss = dismissSheetGesture(deltaX, deltaY, event.timeStamp - start.time);
        if (Math.abs(deltaX) + Math.abs(deltaY) > 6) suppressClick.current = true;
        resetGesture();
        if (dismiss) onClose();
    }
    return <m.dialog ref={ref} className={'sheet motion-sheet ' + className + (swipeDismiss ? ' swipe-sheet' : '')}
        aria-label={title} tabIndex={-1} data-dragging={dragging || undefined}
        data-exiting={!present||undefined} style={{y:offset,opacity}}
        onCancel={event => { event.preventDefault(); if(present)onClose(); }}
        onClick={event => { if (present && event.target === ref.current) onClose(); }}>
        <m.div key={title} className="sheet-inner" inert={!present} initial={{opacity:0}} animate={{opacity:1}} transition={{duration:reduce?0:0.12}}>
            {swipeDismiss ? <div className="sheet-drag-header" onPointerDown={startGesture} onPointerMove={moveGesture} onPointerUp={endGesture}
                onPointerCancel={() => { suppressClick.current = true; resetGesture(); }} onLostPointerCapture={resetGesture}>
                <button type="button" className="sheet-grab" aria-label="Fechar janela" title="Arraste para baixo para fechar"
                    onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } onClose(); }}>
                    <span className="handle" aria-hidden="true"/>
                </button>
                <div className="sheet-heading"><h2>{title}</h2>{headerActions}</div>
            </div> : <><span className="handle"/><div className="sheet-heading"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Fechar janela" onClick={onClose}><X size={21}/></button></div></>}
            {children}
        </m.div>
    </m.dialog>;
}
