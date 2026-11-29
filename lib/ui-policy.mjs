// clock is the server's Brasília wall-clock minute, as used by scheduleState.
export function suggestionCutoff(date,clock){
 if(clock===null||!Number.isFinite(clock))return 1440;
 const current=new Date(clock*60000).toISOString();
 if(date<current.slice(0,10))return 1440;
 if(date>current.slice(0,10))return -1;
 return Number(current.slice(11,13))*60+Number(current.slice(14,16));
}
export function canRestoreOriginal(booking,clock){
 const [h,m]=booking.time.split(':').map(Number);
 return h*60+m>suggestionCutoff(booking.date,clock);
}
export function requiresStartedReset(origin,draft){return origin?.lifecycle==='ongoing'&&['date','time','staffId'].some(key=>origin[key]!==draft[key]);}
export const foldSearch=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export function formatBrasiliaTimestamp(value){const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'Data não informada';}
