export function privacyIds(value:unknown):string[]|null;
export function privacySelection(value:unknown):{id:string;version:number}[]|null;
export function canAnonymize(row:{status:string;lifecycle:string}):boolean;
export function anonymizeSelectedStatement():string;
