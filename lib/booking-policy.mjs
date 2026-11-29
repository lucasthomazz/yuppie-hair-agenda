export function editedLifecycle(previous,draft) {
 const moved=previous.date!==draft.date||previous.time!==draft.time||previous.staff_id!==draft.staffId;
 const reset=['ongoing','delayed','confirmed'].includes(previous.lifecycle)&&moved;
 return {lifecycle:reset?'booked':previous.lifecycle,confirmationRequired:reset&&previous.lifecycle==='ongoing'&&draft.resetStarted!==true};
}
export function bookingAuditNote(previous,draft,lifecycle) {
 const before={date:previous.date,time:previous.time,staffId:previous.staff_id,priceCents:previous.price_cents,duration:previous.duration,lifecycle:previous.lifecycle,version:previous.version};
 const after={date:draft.date,time:draft.time,staffId:draft.staffId,priceCents:draft.priceCents,duration:draft.duration,lifecycle,version:previous.version+1};
 return JSON.stringify({kind:'booking-edit',before,after});
}
