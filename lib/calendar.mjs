export function startOfWeek(date){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}
export function weekDays(date){const start=new Date(startOfWeek(date)+'T12:00:00Z');return Array.from({length:7},(_,i)=>{const d=new Date(start);d.setUTCDate(start.getUTCDate()+i);return d.toISOString().slice(0,10);});}

export function monthDays(month){const start=new Date(startOfWeek(month.slice(0,7)+'-01')+'T12:00:00Z');return Array.from({length:42},(_,i)=>{const d=new Date(start);d.setUTCDate(start.getUTCDate()+i);return d.toISOString().slice(0,10);});}
export function shiftMonth(month,amount){const d=new Date(month.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+amount);return d.toISOString().slice(0,7);}
