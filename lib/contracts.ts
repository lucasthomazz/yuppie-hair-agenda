export type Staff = {
    id: string;
    name: string;
    specialty: string;
    color: string;
    active: number;
};
export type Lifecycle = 'booked' | 'confirmed' | 'ongoing' | 'delayed' | 'completed' | 'no_show';
export type Booking = {
    id: string;
    date: string;
    time: string;
    duration: number;
    description: string;
    client: string;
    staffId: string;
    staffName: string;
    priceCents: number;
    paidCents: number;
    status: string;
    payment?: string;
    version: number;
    lifecycle: Lifecycle;
    contact: string;
    guardian: string;
    cancelReason: string;
    createdAt?: string;
    closedAt?: string;
};
export type Hours = {
    open: string;
    close: string;
    days: number[];
    breakStart: string;
    breakEnd: string;
};
export type Settings = Hours & {
    staff: Record<string, Hours>;
};
export type Block = {
    id: string;
    staffId: string | null;
    date: string;
    start: number;
    end: number;
    reason: string;
};
export type Data = {
    staff: Staff[];
    appointments: Booking[];
    blocks: Block[];
    settings: Settings;
    admin: boolean;
    role: string;
    receipts: number;
    hasMore: boolean;
    updatedAt: string;
    summary?: {pendingCount:number;expectedCents:number;visibleCount:number};
    calendarDates?:string[];
};
export const stateNames: Record<Lifecycle, string> = { booked: 'Agendado', confirmed: 'Confirmado', ongoing: 'Em atendimento', delayed: 'Atrasado', completed: 'Concluído', no_show: 'Não compareceu' };
export const paymentNames: Record<string, string> = { debit: 'Débito', credit: 'Crédito', cash: 'Dinheiro', pix: 'Pix' };
export const money = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v / 100);
export const day = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
export const shift = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const longDate = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
export const endTime = (time: string, duration: number) => { const [h, m] = time.split(':').map(Number); const end = h * 60 + m + duration; return String(Math.floor(end / 60)).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0'); };
export const errorMessage = (e: unknown) => e instanceof Error ? e.message : 'Não foi possível concluir.';
export class ApiError extends Error { constructor(message:string,public status:number,public code:string){super(message);} }
export async function api<T = Record<string, unknown>>(path:string,method='GET',value?:unknown,options?:{signal?:AbortSignal}):Promise<T>{
 const timeout=AbortSignal.timeout(path.split('?')[0]==='backup'?120000:20000);
 let res:Response;try{res=await fetch('/api/'+path,{method,headers:value?{'Content-Type':'application/json'}:{},body:value?JSON.stringify(value):undefined,signal:options?.signal?AbortSignal.any([options.signal,timeout]):timeout});}catch(e){if(options?.signal?.aborted)throw e;throw new Error('Sem resposta da conexão. Confira sua internet e tente novamente.');}
 let data:{error?:string;code?:string};try{data=await res.json();}catch{throw new Error('A resposta foi interrompida. Tente novamente.');}
 if(!res.ok){if(data.code==='MANAGEMENT_REQUIRED')window.dispatchEvent(new Event('management-expired'));throw new ApiError(data.error||'Não foi possível concluir.',res.status,data.code||'REQUEST_FAILED');}return data as T;
}
