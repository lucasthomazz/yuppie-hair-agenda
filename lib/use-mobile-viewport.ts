'use client';
import {useEffect} from 'react';
const surfaces='.sheet, .management-lock, .salon-popover, .history-view, .main-content, .app-shell';
function keyboardControl(element:Element|null):element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  if (element.isContentEditable || element.matches('textarea, select')) return true;
  return element instanceof HTMLInputElement && !['button','submit','reset','checkbox','radio','file','color','range','hidden','image'].includes(element.type);
}
function surfaceColor(element:Element|null) {
  let surface=element?.closest(surfaces) || document.querySelector('.management-lock, dialog[open].sheet') || document.querySelector('.main-content');
  while(surface && surface!==document.body && surface!==document.documentElement){
    const color=getComputedStyle(surface).backgroundColor;
    if(color!=='transparent' && color!=='rgba(0, 0, 0, 0)') return color;
    surface=surface.parentElement;
  }
  return getComputedStyle(document.querySelector('.app-shell') || document.body).backgroundColor;
}
export function useMobileViewport(){
  useEffect(()=>{
    let frame=0;
    const root=document.documentElement;
    const paintSurface=(element:Element|null)=>{
      root.style.setProperty('--keyboard-surface',surfaceColor(element));
      root.classList.add('keyboard-surface-active');
    };
    const onFocus=(event:FocusEvent)=>{
      // iOS samples the page as input focus opens its native accessory view.
      // Paint synchronously; waiting for animation frames can be too late.
      if(event.target instanceof Element && keyboardControl(event.target)) paintSurface(event.target);
      update();
    };
    const update=()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const view=window.visualViewport;
        const height=Math.round(view?.height || window.innerHeight);
        const inset=Math.max(0,Math.round(window.innerHeight-height-(view?.offsetTop || 0)));
        root.style.setProperty('--app-height',height+'px');
        root.style.setProperty('--keyboard-inset',inset+'px');
        root.classList.toggle('keyboard-open',inset>120);
        const active=document.activeElement;
        const typing=keyboardControl(active);
        // Match the canvas before opening and throughout keyboard dismissal.
        if(typing || inset>120){
          paintSurface(typing?active:null);
        }else{
          root.classList.remove('keyboard-surface-active');
          root.style.removeProperty('--keyboard-surface');
        }
      });
    };
    const observer=new MutationObserver(update);
    observer.observe(document.body,{childList:true,subtree:true});
    update();
    window.addEventListener('resize',update);
    window.visualViewport?.addEventListener('resize',update);
    window.visualViewport?.addEventListener('scroll',update);
    document.addEventListener('focusin',onFocus);
    document.addEventListener('focusout',update);
    return()=>{
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize',update);
      window.visualViewport?.removeEventListener('resize',update);
      window.visualViewport?.removeEventListener('scroll',update);
      document.removeEventListener('focusin',onFocus);
      document.removeEventListener('focusout',update);
      ['--app-height','--keyboard-inset','--keyboard-surface'].forEach(property=>root.style.removeProperty(property));
      root.classList.remove('keyboard-open','keyboard-surface-active');
    };
  },[]);
}
