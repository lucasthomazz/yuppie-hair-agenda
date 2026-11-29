export type ScheduleBooking = {date:string;time:string;duration:number;status:string;lifecycle:string};
export type ScheduleState = 'booked'|'soon'|'ongoing'|'awaiting_completion'|'delayed'|'completed'|'no_show'|'cancelled'|'syncing';
export function brasiliaMinute(epochMs:number):number;
export function elapsedServerMinute(epochMs:number,anchorPerformance:number,currentPerformance:number):number;
export function scheduleState(booking:ScheduleBooking,clock:number|null):ScheduleState;
export function canFinishService(booking:ScheduleBooking,clock:number|null):boolean;
export const scheduleNames:Record<ScheduleState,string>;
