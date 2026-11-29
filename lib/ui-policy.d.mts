export function suggestionCutoff(date:string,clock:number|null):number;
export function canRestoreOriginal(booking:{date:string;time:string},clock:number|null):boolean;
export function requiresStartedReset(origin:{lifecycle:string;date:string;time:string;staffId:string}|null,draft:{date:string;time:string;staffId:string}):boolean;
export function foldSearch(value:unknown):string;
export function formatBrasiliaTimestamp(value:string):string;
