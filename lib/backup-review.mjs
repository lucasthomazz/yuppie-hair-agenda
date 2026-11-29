export function normalizeBackupTimestamp(value){const source=/^\d{4}-\d{2}-\d{2}[T ]\d/.test(value)&&!/(?:[zZ]|[+-]\d{2}:?\d{2}|UTC|GMT)$/i.test(value)?value+'Z':value;const epoch=Date.parse(source);return new Date(Number.isFinite(epoch)?epoch:Date.parse(value)).toISOString();}
export function backupWarnings(data) {
 const totals=new Map(),financial=new Set();
 for(const p of data.payments){totals.set(p.appointment_id,(totals.get(p.appointment_id)||0)+p.amount);financial.add(p.appointment_id+':'+(p.amount>0?'pay':'refund'));}
 const unpaid=data.appointments.filter(a=>(a.lifecycle==='completed'||a.status==='paid')&&a.status!=='cancelled'&&(a.status==='paid'?a.price_cents:0)+(totals.get(a.id)||0)<a.price_cents).length;
 const unsupported=data.events.filter(e=>['pay','refund'].includes(e.action)&&!financial.has(e.appointment_id+':'+e.action)).length;
 return [...(unpaid?[`${unpaid} atendimento(s) concluído(s) com saldo em aberto. Pode ser um registro antigo ou um estorno posterior; confira antes de recuperar.`]:[]),...(unsupported?[`${unsupported} evento(s) financeiro(s) sem lançamento correspondente nesta cópia. Serão identificados como informação importada e não como pagamento.`]:[])];
}
export function importedAuditEvent(event,importer,importedAt) {
 let source={sourceActor:event.actor,sourceCreatedAt:event.created_at,sourceAction:event.action.replace(/^(?:imported:)+/,''),sourceNote:event.note||''};
 if(event.action.startsWith('imported:')){
  try{const prior=JSON.parse(event.note);if(prior.kind==='imported-event'&&typeof prior.sourceActor==='string'&&typeof prior.sourceCreatedAt==='string'&&typeof prior.sourceAction==='string'&&typeof prior.sourceNote==='string')source={sourceActor:prior.sourceActor,sourceCreatedAt:prior.sourceCreatedAt,sourceAction:prior.sourceAction.replace(/^(?:imported:)+/,''),sourceNote:prior.sourceNote};}catch{/* Older imported notes remain plain source text. */}
 }
 source={sourceActor:source.sourceActor.slice(0,160),sourceCreatedAt:source.sourceCreatedAt.slice(0,50),sourceAction:source.sourceAction.slice(0,71),sourceNote:source.sourceNote.slice(0,1400)};
 const provenance={kind:'imported-event',...source,importedAt};
 while(JSON.stringify(provenance).length>2000)provenance.sourceNote=provenance.sourceNote.slice(0,-64);
 return {...event,action:'imported:'+source.sourceAction,actor:importer,created_at:importedAt,note:JSON.stringify(provenance)};
}
