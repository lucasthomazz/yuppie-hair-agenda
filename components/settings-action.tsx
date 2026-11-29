'use client';
import {createContext,useCallback,useContext,useMemo,useRef,useState,type ReactNode} from 'react';
import {errorMessage} from '../lib/contracts';

const ActionContext=createContext<{busy:boolean;acquire:()=>boolean;release:()=>void}|null>(null);
export function SettingsActionScope({children}:{children:ReactNode}){
 const [busy,setBusy]=useState(false);const pending=useRef(false);
 const acquire=useCallback(()=>{if(pending.current)return false;pending.current=true;setBusy(true);return true;},[]);
 const release=useCallback(()=>{pending.current=false;setBusy(false);},[]);
 const value=useMemo(()=>({busy,acquire,release}),[busy,acquire,release]);
 return <ActionContext.Provider value={value}>{children}</ActionContext.Provider>;
}

export function useSettingsAction(notify:(message:string)=>void){
 const [localBusy,setBusy]=useState(false),[error,setError]=useState('');
 const shared=useContext(ActionContext);
 const busy=localBusy||Boolean(shared?.busy);
 const pending=useRef(false);
 async function run(change:()=>Promise<void>,message?:string,refresh?:()=>Promise<void>){
  if(pending.current||shared&&!shared.acquire())return false;
  pending.current=true;setBusy(true);setError('');
  try{
   await change();
   if(message)notify(message);
   if(refresh)try{await refresh();}catch{setError('A alteração foi salva, mas a lista não atualizou. Tente atualizar novamente.');}
   return true;
  }catch(e){setError(errorMessage(e));return false;}
  finally{pending.current=false;shared?.release();setBusy(false);}
 }
 return {busy,error,setError,run};
}
