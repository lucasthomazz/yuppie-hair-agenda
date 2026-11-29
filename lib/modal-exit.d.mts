export function waitForModalExit<Handle=ReturnType<typeof setTimeout>>(animation:PromiseLike<unknown>,finish:()=>void,options?:{timeout?:number;schedule?:(callback:()=>void,delay:number)=>Handle;cancel?:(handle:Handle)=>void}):()=>void;
export function releaseSheetGesture<T>(gesture:{current:T|null},present:boolean,snapBack:()=>void):boolean;
