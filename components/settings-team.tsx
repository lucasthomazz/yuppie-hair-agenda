'use client';
import {useEffect,useState} from 'react';
import {Copy,Users} from 'lucide-react';
import AnimatedDetails from './animated-details';
import {useSettingsAction} from './settings-action';
import {api,errorMessage,type Staff} from '../lib/contracts';

export type SalonMember={userId:string;role:string;staffId:string|null};
type Invite={id:string;role:string;staffId:string|null;expiresAt:number};
type InvitesReply={invites:Invite[];pendingCount:number};
export default function SettingsTeam({staff,members,actor,onReload,notify}:{staff:Staff[];members:SalonMember[];actor:string;onReload:()=>Promise<void>;notify:(message:string)=>void}){
 const [role,setRole]=useState('operator'),[inviteStaff,setInviteStaff]=useState(''),[invite,setInvite]=useState(''),[invites,setInvites]=useState<Invite[]>([]),[loading,setLoading]=useState(true),[inviteError,setInviteError]=useState('');
 const {busy,error,run}=useSettingsAction(notify);
 async function loadInvites(){const result=await api<InvitesReply>('team');setInvites(result.invites);setInviteError('');}
 useEffect(()=>{let active=true;void api<InvitesReply>('team').then(result=>{if(active)setInvites(result.invites);}).catch(e=>{if(active)setInviteError(errorMessage(e));}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
 async function refresh(){await Promise.all([loadInvites(),onReload()]);}
 return <AnimatedDetails className="settings-group" summary={<><Users size={19} aria-hidden="true"/>Acesso da equipe</>}>
  <p>Convide outra conta para a mesma agenda. Cada convite vale por 24 horas, é de uso único e pode ser revogado abaixo.</p>
  <p className="small-note">A pessoa convidada deve entrar com a própria conta, sem registros de salão próprios, e escolher “Entrar na equipe” na Agenda. O código de gestão fica somente com o responsável.</p>
  <fieldset className="booking-fields" disabled={busy}><label>Permissão do convite<select value={role} onChange={e=>{setRole(e.target.value);setInvite('');}}><option value="operator">Recepção · agenda da equipe</option><option value="professional">Profissional · apenas sua agenda</option></select></label>
   {role==='professional'&&<label>Profissional vinculado<select value={inviteStaff} onChange={e=>setInviteStaff(e.target.value)}><option value="">Selecione</option>{staff.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
   <button type="button" disabled={busy||role==='professional'&&!inviteStaff} className="button secondary full" onClick={()=>void run(async()=>{const result=await api<{code:string}>('team','POST',{action:'invite',role,staffId:role==='professional'?inviteStaff:null});setInvite(result.code);},'Convite gerado. Compartilhe apenas com a pessoa convidada.',loadInvites)}>Gerar convite</button>
  </fieldset>
  {invite&&<div className="settings-review-panel"><strong>Copie o novo convite</strong><code className="invite-code">{invite}</code><button type="button" className="text-button" onClick={()=>void navigator.clipboard.writeText(invite).then(()=>notify('Convite copiado.')).catch(()=>notify('Selecione o convite e copie manualmente.'))}><Copy size={16} aria-hidden="true"/>Copiar convite</button><p>Por segurança, o código completo só aparece ao gerar o convite.</p></div>}
  {error&&<p className="form-error" role="alert">{error}</p>}
  <h3>Convites pendentes</h3>{loading?<p role="status">Carregando convites…</p>:!invites.length&&!inviteError?<p className="small-note">Nenhum convite pendente.</p>:invites.map(row=><div className="block-row" key={row.id}><div><strong>{row.role==='professional'?staff.find(s=>s.id===row.staffId)?.name||'Profissional':'Recepção'}</strong><p>Expira em {new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(row.expiresAt))} · Brasília</p></div><button type="button" className="text-button danger-text" disabled={busy} onClick={()=>{if(!window.confirm('Revogar este convite? Ele deixará de funcionar.'))return;void run(async()=>{await api('team','POST',{action:'revoke',id:row.id});setInvite('');},'Convite revogado.',loadInvites);}}>Revogar</button></div>)}
  {inviteError&&<p className="form-error" role="alert">{inviteError}<button type="button" className="text-button" onClick={()=>void run(loadInvites)}>Tentar atualizar convites</button></p>}
  <h3 className="settings-subtitle">Contas com acesso</h3>{members.map(member=><div className="block-row" key={member.userId}><div><strong>{member.userId===actor?'Sua conta':staff.find(s=>s.id===member.staffId)?.name||'Membro da equipe'}</strong><p>{member.role==='owner'?'Responsável':member.role==='professional'?'Agenda individual':'Recepção'} · conta …{member.userId.slice(-6)}</p></div>{member.userId!==actor&&member.role!=='owner'&&<button type="button" className="text-button danger-text" disabled={busy} onClick={()=>{if(!window.confirm('Remover o acesso desta conta ao salão?'))return;void run(async()=>{await api('settings','POST',{action:'removeMember',userId:member.userId});},'Acesso removido.',refresh);}}>Remover acesso</button>}</div>)}
 </AnimatedDetails>;
}
