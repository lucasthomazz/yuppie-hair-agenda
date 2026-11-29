export const MAX_IMAGE_BYTES:number;
export class OcrError extends Error {status:number;constructor(message:string,status?:number);}
export function validateImage(image:unknown):string;
export function normalizeOcrText(text:string):string;
export function readComandaImage(image:string,key:string|undefined,options?:{fetcher?:typeof fetch;signal?:AbortSignal}):Promise<{text:string}>;
