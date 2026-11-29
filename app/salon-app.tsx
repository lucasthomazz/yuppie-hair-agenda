'use client';
import AgendaCalendar from '../components/agenda-calendar';
import ConfirmAction from '../components/confirm-action';
import LedgerHistory from '../components/ledger-history';
import RefundForm from '../components/refund-form';
import {suggestionCutoff,canRestoreOriginal,requiresStartedReset,foldSearch} from '../lib/ui-policy.mjs';
import HistoryTimeline from '../components/history-timeline';
import HistoryControls from '../components/history-controls';
import AppSplash from '../components/app-splash';
import FloatingPopover from '../components/floating-popover';
import AgendaTimeline from '../components/agenda-timeline';
import AgendaFilters from '../components/agenda-filters';
import EditProfessionalPicker from '../components/edit-professional-picker';
import AppointmentDetail from '../components/appointment-detail';
import PaymentForm from '../components/payment-form';
import CancelBooking from '../components/cancel-booking';
import ComandaCapture from '../components/comanda-capture';
import { useSalonClock } from '../lib/use-salon-clock';
import {startOfWeek} from '../lib/calendar.mjs';
import {useMobileViewport} from '../lib/use-mobile-viewport';
import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { CalendarDays, ScanLine, Users, Clock3, ChevronRight, Plus, Check, History, FileText, Pencil, RefreshCw, LoaderCircle, AlertCircle, CheckCircle2, LockKeyhole } from 'lucide-react';
import { parseComanda, moneyToCents, minutes, validDate } from '../lib/domain.mjs';
import { api, errorMessage, money, day, shift, longDate, endTime, Booking, Data, Lifecycle, Settings } from '../lib/contracts';
import Sheet from '../components/sheet';
import SheetPresence from '../components/sheet-presence';
import AnimatedDetails from '../components/animated-details';
import ActionFeedback from '../components/action-feedback';
import ComandaProgress from '../components/comanda-progress';
import {comandaStage} from '../lib/comanda-stage.mjs';
import {PageTransition,ResultTransition,AnimatedStatus} from '../components/motion-scenes';
import {LayoutGroup} from 'motion/react';
import * as m from 'motion/react-m';
import ManagementLock from '../components/management-lock';
import SalonSettings from '../components/salon-settings';
type Draft = {
    id: string;
    date: string;
    time: string;
    duration: number;
    description: string;
    client: string;
    staffId: string;
    price: string;
    contact: string;
    guardian: string;
    override: boolean;
    version?: number;
};
const emptyData: Data = { staff: [], appointments: [], blocks: [], settings: { open: '09:00', close: '19:00', days: [1, 2, 3, 4, 5, 6], breakStart: '', breakEnd: '', staff: {} }, admin: false, role: 'operator', receipts: 0, hasMore: false, updatedAt: '' };
export default function SalonApp() {
    useMobileViewport();
    const clock = useSalonClock();
    const serverDay = clock === null ? day() : new Date(clock * 60000).toISOString().slice(0, 10);
    const serverDayRef = useRef(serverDay);
    const initialClockDate = useRef(false);
    const initialLocalDate = useRef(day());
    const mainRef=useRef<HTMLElement>(null);
    const hasLoaded=useRef(false);
    const loadedTab=useRef('');
    const [tab, setTab] = useState('agenda');
    const [date, setDate] = useState(day());
    useEffect(() => {
        const previousDay = serverDayRef.current;
        serverDayRef.current = serverDay;
        if (clock === null) return;
        if (!initialClockDate.current) {
            initialClockDate.current = true;
            if (date === initialLocalDate.current && date !== serverDay) void Promise.resolve().then(() => setDate(serverDay));
        } else if (previousDay !== serverDay && date === previousDay) {
            void Promise.resolve().then(() => setDate(serverDay));
        }
    }, [clock, serverDay, date]);
    const [data, setData] = useState<Data>(emptyData);
    const [loading, setLoading] = useState(true);
    const [launching,setLaunching]=useState(true);
    const completeLaunch=useCallback(()=>setLaunching(false),[]);
    const [loadError, setLoadError] = useState('');
    const [refreshError,setRefreshError]=useState('');
    const [loadedQuery,setLoadedQuery]=useState('');
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [searchQuery,setSearchQuery]=useState('');
    useEffect(()=>{const timer=setTimeout(()=>setSearchQuery(search.trim().slice(0,200)),300);return()=>clearTimeout(timer);},[search]);
    const loadAbort=useRef<AbortController|null>(null);
    const focusNextTab=useRef(false);
    const [salonDraft,setSalonDraft]=useState<Settings|null>(null);
    const salonDirty=useRef(false);
    const [locking,setLocking]=useState(false);
    const [confirmation,setConfirmation]=useState<{title:string;message:string}|null>(null);
    const confirmResolve=useRef<((accepted:boolean)=>void)|null>(null);
    useEffect(()=>()=>{confirmResolve.current?.(false);},[]);
    function confirmChoice(message:string,title='Confirmar ação'){confirmResolve.current?.(false);return new Promise<boolean>(resolve=>{confirmResolve.current=resolve;setConfirmation({title,message});});}
    function answerConfirmation(accepted:boolean){setConfirmation(null);const resolve=confirmResolve.current;confirmResolve.current=null;resolve?.(accepted);}
    const [ledgerState,setLedgerState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
    const [ledgerError,setLedgerError]=useState('');
    const [availabilityState,setAvailabilityState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
    const [availabilityRetry,setAvailabilityRetry]=useState(0);
    const [historyState, setHistoryState] = useState('all');
    const [historyFrom, setHistoryFrom] = useState(day());
    const [historyTo, setHistoryTo] = useState(day());
    const [page, setPage] = useState(0);
    const [toast, setToast] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const detailJob = useRef(0);
    const draftChanged = useRef(false);
    const editingOrigin = useRef<Booking | null>(null);
    const bookingScrollRef = useRef<HTMLDivElement>(null);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [review, setReview] = useState(false);
    const compactBooking = !review;
    const [editing, setEditing] = useState(false);
    const [bookingScheduleActive, setBookingScheduleActive] = useState(false);
    const [warnings, setWarnings] = useState<string[]>([]);
    const [detail, setDetail] = useState<Booking | null>(null);
    const [pay, setPay] = useState(false);
    const [refund, setRefund] = useState(false);
    const [cancel, setCancel] = useState(false);
    const [reason, setReason] = useState('');
    const [payment, setPayment] = useState('');
    const [amount, setAmount] = useState('');
    const [paymentId, setPaymentId] = useState('');
    const [pinOpen, setPinOpen] = useState(false);
    const [joinOpen, setJoinOpen] = useState(false);
    const [joinCode, setJoinCode] = useState('');
    const [ocrStatus, setOcrStatus] = useState('');
    const [scanComplete,setScanComplete]=useState(false);
    const [ocrError, setOcrError] = useState('');
    const [rawText, setRawText] = useState('');
    const [showText, setShowText] = useState(false);
    const [draftSchedule, setDraftSchedule] = useState<{
        date: string;
        staffId: string;
        data: {busy: Pick<Booking,'id'|'date'|'time'|'duration'|'staffId'>[];blocks:Data['blocks'];settings:Data['settings']};
    } | null>(null);
    const [ledger, setLedger] = useState<{
        payments: {
            id: string;
            amount: number;
            method: string;
            createdAt: string;
            note: string;
        }[];
        events: {
            action: string;
            createdAt: string;
            note: string;
            actor: string;
        }[];
    }>({ payments: [], events: [] });
    const fileRef = useRef<HTMLInputElement>(null);
    const cameraRef = useRef<HTMLInputElement>(null);
    const workerRef = useRef<{
        cancel?: () => void;
        terminate: () => void;
    } | null>(null);
    const cancelledOcr = useRef(false);
    const ocrJob = useRef(0);
    const loadJob = useRef(0);
    const suspended = useRef<Draft | null>(null);
    const pinTarget = useRef('salon');
    const admin = data.admin;
    const staff = data.staff;
    const activeStaff = staff.filter(s => s.active);
    const bookings = data.appointments;
    const notify = (text: string) => setToast(text);
    const weekStart=startOfWeek(date);
    const rangeStart=weekStart;
    const historyError=tab==='history'?(!validDate(historyFrom)||!validDate(historyTo)?'Preencha as duas datas.':historyFrom>historyTo?'A data inicial deve ser anterior ou igual à data final.':(Date.parse(historyTo)-Date.parse(historyFrom))/86400000>366?'Escolha um período de até um ano.':''):'';
    const dataMode=tab==='history'?'history':'agenda';
    const queryKey=JSON.stringify([dataMode,date,filter,searchQuery,historyState,historyFrom,historyTo,page,rangeStart,weekStart]);
    const resultsReady=loadedQuery===queryKey&&!refreshError&&!historyError;
    const reload = useCallback(async () => { const job = ++loadJob.current;if(historyError){setLoading(false);return;} loadAbort.current?.abort();const controller=new AbortController();loadAbort.current=controller; const params: Record<string,string> = dataMode === 'history' ? { from: historyFrom, to: historyTo, date: historyFrom, mode: 'history', staff: filter, q: searchQuery, state: historyState, page: String(page) } : { from: rangeStart, to: shift(weekStart, 6), mode: 'agenda', date, staff: filter, q: searchQuery }; const result = await api<Data>('data?' + new URLSearchParams(params),'GET',undefined,{signal:controller.signal}).catch(e=>{if(controller.signal.aborted)return null;throw e;}); if (!result || job !== loadJob.current)
        return; hasLoaded.current=true;loadedTab.current=dataMode;setData(result);setLoadedQuery(queryKey);setRefreshError(''); setLoadError(''); setLoading(false); if (!result.admin) {
        setTab(current=>['history','salon'].includes(current)?'agenda':current);
        setDetail(null);
    } if (suspended.current && result.staff.some(s => s.active)) {
        setDraft({ ...suspended.current, staffId: suspended.current.staffId || result.staff.find(s => s.active)!.id });
        suspended.current = null;
        setReview(false);
        setTab('scan');
    } return result; }, [dataMode, date, filter, searchQuery, historyState, rangeStart, weekStart, historyFrom, historyTo, page,queryKey,historyError]);
    useEffect(() => { let active = true; if(hasLoaded.current&&!['agenda','history'].includes(tab)){void Promise.resolve().then(()=>{if(active)setLoading(false);});return()=>{active=false;};} void Promise.resolve().then(() => { if (active)
        setLoading(!hasLoaded.current||loadedTab.current!==dataMode); return reload(); }).catch(e => { if (active) {
        if(hasLoaded.current)setRefreshError(errorMessage(e));else setLoadError(errorMessage(e));
        setLoading(false);
    } }); return () => { active = false; }; }, [reload, dataMode,tab]);
    useEffect(()=>{
        const update=()=>{if(document.visibilityState!=='visible')return;
            if(['agenda','history'].includes(tab))void reload().catch(e=>setRefreshError(errorMessage(e)));
            else if(admin)void api<{unlocked:boolean}>('management').then(result=>{if(!result.unlocked)window.dispatchEvent(new Event('management-expired'));}).catch(()=>undefined);
        };
        window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);const timer=setInterval(update,30000);
        return()=>{window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);clearInterval(timer);};
    },[reload,tab,admin]);
    useEffect(() => { const expired = () => { confirmResolve.current?.(false);confirmResolve.current=null;setConfirmation(null);detailJob.current++; setDate(serverDayRef.current);setRefreshError('');setData(d => ({ ...d, admin: false, appointments: [] })); setDetail(null); setLedger({ payments: [], events: [] }); setTab('agenda'); notify('Acesso de gestão encerrado. Desbloqueie novamente para continuar.'); }; window.addEventListener('management-expired', expired); return () => window.removeEventListener('management-expired', expired); }, []);
    useEffect(()=>{
        if(!admin)return;
        let timer:ReturnType<typeof setTimeout>,lastHeartbeat=-Infinity;
        const expire=()=>{void api('management','DELETE',{}).catch(()=>undefined).finally(()=>{setData(d=>({...d,admin:false,appointments:[]}));setTab('agenda');setDetail(null);});};
        const reset=()=>{clearTimeout(timer);timer=setTimeout(expire,15*60000);};
        const interaction=()=>{reset();if(performance.now()-lastHeartbeat>60000){lastHeartbeat=performance.now();void api('management','POST',{action:'heartbeat'}).catch(()=>undefined);}};
        reset();window.addEventListener('pointerdown',interaction);window.addEventListener('keydown',interaction);
        return()=>{clearTimeout(timer);window.removeEventListener('pointerdown',interaction);window.removeEventListener('keydown',interaction);};
    },[admin]);
    useEffect(() => { if (!toast)
        return; const t = setTimeout(() => setToast(''), 5000); return () => clearTimeout(t); }, [toast]);
    useEffect(() => () => { cancelledOcr.current = true; workerRef.current?.terminate(); }, []);
    useEffect(()=>{
        if(!draft?.date||!draft.staffId)return;
        const controller=new AbortController(),selected=draft.date,staffId=draft.staffId;
        void Promise.resolve().then(()=>{if(!controller.signal.aborted)setAvailabilityState('loading');});
        void api<{busy:Pick<Booking,'id'|'date'|'time'|'duration'|'staffId'>[];blocks:Data['blocks'];settings:Data['settings']}>('availability?date='+selected+'&staff='+encodeURIComponent(staffId),'GET',undefined,{signal:controller.signal}).then(result=>{if(!controller.signal.aborted){setDraftSchedule({date:selected,staffId,data:result});setAvailabilityState('ready');}}).catch(()=>{if(!controller.signal.aborted){setDraftSchedule(null);setAvailabilityState('error');}});
        return()=>controller.abort();
    },[draft?.date,draft?.staffId,availabilityRetry]);
    useEffect(()=>{
        if(!focusNextTab.current||loading||pinOpen)return;
        const frame=requestAnimationFrame(()=>{const heading=mainRef.current?.querySelector<HTMLElement>('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});focusNextTab.current=false;}});
        return()=>cancelAnimationFrame(frame);
    },[tab,loading,pinOpen]);
    function navigate(next:string){focusNextTab.current=true;setTab(next);setPage(0);setSearch('');setSearchQuery('');mainRef.current?.scrollTo({top:0});}
    function close() { if (busy)
        return; if(draft && draftChanged.current && !window.confirm('Descartar as alterações deste agendamento?')) return; detailJob.current++; draftChanged.current=false; setDraft(null); setDetail(null); setPay(false); setRefund(false); setCancel(false); setPayment(''); setError(''); setRawText(''); setShowText(false); setJoinOpen(false); setReason(''); setLedger({ payments: [], events: [] }); }
    function unlock(target = 'salon') { pinTarget.current = target; setPinOpen(true); }
    function selectAgendaDate(next: string) {
        if (!validDate(next) || next === date) return;
        loadJob.current++;
        setPage(0);
        setDate(next);
        setLoading(true);
        mainRef.current?.scrollTo({ top: 0 });
    }

    async function lock(force=false){
        if(locking)return;
        if(!force&&salonDirty.current&&!await confirmChoice('Há alterações não salvas no expediente. Bloquear e manter o rascunho para revisar depois?','Bloquear gestão'))return;
        setLocking(true);try{await api('management','DELETE',{});detailJob.current++;setData(d=>({...d,admin:false,appointments:[]}));setTab('agenda');setDetail(null);notify(salonDirty.current?'Gestão bloqueada. Rascunho mantido para revisão.':'Gestão bloqueada.');}catch(e){notify('Não foi possível bloquear a gestão. '+errorMessage(e));}finally{setLocking(false);}
    }
    function newDraft() { setBookingScheduleActive(false); draftChanged.current=false; setEditing(false); setReview(false); setRawText(''); setWarnings([]); setError(''); setDraft({ id: crypto.randomUUID(), date, time: '', duration: 30, description: '', client: '', staffId: filter !== 'all' ? filter : activeStaff.length === 1 ? activeStaff[0].id : '', price: '', contact: '', guardian: '', override: false }); }
    function rebook(b: Booking) { setBookingScheduleActive(false); draftChanged.current=true;detailJob.current++;setDetail(null);setReview(false);setEditing(false);setError('');setDraft({...b,id:crypto.randomUUID(),version:undefined,date:serverDay,time:'',staffId:activeStaff.some(s=>s.id===b.staffId)?b.staffId:'',price:(b.priceCents/100).toFixed(2).replace('.',','),override:false}); }
    function editBooking(b: Booking) { setBookingScheduleActive(false); editingOrigin.current=b; draftChanged.current=false;detailJob.current++; setDetail(null); setReview(false); setEditing(true); setError(''); setDraft({ ...b, price: (b.priceCents / 100).toFixed(2).replace('.', ','), override: false }); }
    useEffect(() => {
        if (compactBooking && error) bookingScrollRef.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: 'nearest' });
    }, [compactBooking, error]);
    function returnFromEdit() {
        if (busy) return;
        if (draftChanged.current && !window.confirm('Descartar as alterações deste agendamento?')) return;
        const original = editingOrigin.current;
        draftChanged.current = false;
        close();
        if (original) void showDetail(data.appointments.find(booking => booking.id === original.id) ?? original);
    }
    function updateDraft<K extends keyof Draft>(key: K, value: Draft[K]) { if (compactBooking && ['date', 'time', 'duration', 'staffId'].includes(key)) setBookingScheduleActive(true); draftChanged.current=true; setDraft(d => d ? { ...d, [key]: value } : d); setError(''); }
    async function saved(message: string) { close(); try {
        await reload();
        notify(message);
    }
    catch {
        notify(message + ' Não foi possível atualizar a lista; toque em atualizar.');
    } }
    async function saveBooking() { if (!draft)
        return; const priceCents = moneyToCents(draft.price); if (!draft.client.trim() || !draft.description.trim() || !draft.date || !draft.time || !draft.staffId || priceCents === null) {
        setError('Complete cliente, serviço, valor, data, horário e profissional antes de confirmar.');
        setReview(false);
        return;
    }
    const resetStarted=editing&&requiresStartedReset(editingOrigin.current,draft);
    if(resetStarted&&!await confirmChoice('Este atendimento já foi iniciado. Remarcar voltará a situação para Agendado. Os pagamentos serão preservados. Continuar?','Remarcar atendimento'))return;
    setBusy(true); setError(''); try {
        await api('appointments', editing ? 'PATCH' : 'POST', { ...draft, priceCents, action: 'edit',resetStarted });
        if(review)setScanComplete(true);
        setReview(false);
        setDraft(null);
        setRawText('');
        setDate(draft.date);
        setTab('agenda');
        try {
            await reload();
            notify(editing ? 'Agendamento atualizado.' : 'Atendimento confirmado na agenda.');
        }
        catch {
            notify('Agendamento salvo. Atualize a agenda para conferir.');
        }
    }
    catch (e) {
        setError(errorMessage(e));
        setReview(false);
    }
    finally {
        setBusy(false);
    } }
    async function changeState(state: Lifecycle) { if (!detail)
        return; if(state==='no_show'){if(!await confirmChoice('Marcar '+detail.client+' como não compareceu? O horário será liberado.'+(detail.date>serverDay?' Este atendimento está marcado para '+longDate(detail.date)+'.':''),'Registrar falta'))return;}else if(detail.date>serverDay&&!await confirmChoice('Este atendimento está marcado para '+longDate(detail.date)+'. Deseja alterar a situação antecipadamente?','Alterar situação'))return; setBusy(true); setError(''); try {
        await api('appointments', 'PATCH', { id: detail.id, version: detail.version, action: 'state', state });
        setDetail(null);
        await saved('Situação do atendimento atualizada.');
    }
    catch (e) {
        setError(errorMessage(e));
    }
    finally {
        setBusy(false);
    } }
    async function finish(action: 'pay' | 'refund' | 'cancel') { if (!detail)
        return; setBusy(true); setError(''); try {
        const amountCents = moneyToCents(amount);
        await api('appointments', 'PATCH', { id: detail.id, version: detail.version, action, payment, amountCents, paymentId, reason, note: reason });
        if (action === 'pay') {
            setPay(false);
            setReason('');
            try {
                const result = await reload();
                const updated = result?.appointments.find(record => record.id === detail.id);
                if (updated) await showDetail(updated); else setDetail(null);
                notify('Pagamento registrado.');
            } catch {
                setDetail(null);
                notify('Pagamento registrado. Atualize a agenda para conferir o saldo.');
            }
            return;
        }
        setDetail(null);
        setPay(false);
        setRefund(false);
        setCancel(false);
        await saved(action === 'cancel' ? 'Agendamento cancelado; histórico preservado.' : action === 'refund' ? 'Estorno registrado.' : 'Pagamento registrado. O horário permanece reservado.');
    }
    catch (e) {
        setError(errorMessage(e));
    }
    finally {
        setBusy(false);
    } }
    async function showDetail(b: Booking) { const job=++detailJob.current; setDetail(b); setError(''); setReason(''); setPay(false); setRefund(false); setCancel(false); setLedger({ payments: [], events: [] }); if (admin && tab === 'history') {
        setLedgerState('loading');setLedgerError('');
        try {
            const r = await api<typeof ledger>('records?id=' + encodeURIComponent(b.id));
            if(job===detailJob.current){setLedger(r);setLedgerState('ready');}
        }
        catch (e) {
            if(job===detailJob.current){setLedgerError(errorMessage(e));setLedgerState('error');}
        }
    } }
    function openPayment(isRefund = false) { if (!detail)
        return; setPayment(''); setPaymentId(crypto.randomUUID()); setAmount(((isRefund ? detail.paidCents : Math.max(0, detail.priceCents - detail.paidCents)) / 100).toFixed(2).replace('.', ',')); setReason(''); setRefund(isRefund); setPay(true); }
    async function readPhoto(file?: File) {
        if (!file)
            return;
        if (ocrStatus)
            return;
        if (file.size > 15 * 1024 * 1024) {
            setOcrError('A foto deve ter até 15 MB.');
            return;
        }
        if (!['image/jpeg', 'image/png', 'image/webp', 'image/bmp'].includes(file.type)) {
            setOcrError('Use uma foto JPG, PNG ou WebP. No iPhone, fotografe pela câmera desta tela.');
            return;
        }
        setOcrError('');
        setScanComplete(false);
        setOcrStatus('Preparando sua foto');
        cancelledOcr.current = false;
        const job = ++ocrJob.current;
        const stopped = () => cancelledOcr.current || job !== ocrJob.current;
        const controller = new AbortController();
        workerRef.current = { cancel: () => controller.abort(), terminate: () => controller.abort() };
        let bitmap: ImageBitmap | undefined;
        let canvas: HTMLCanvasElement | undefined;
        try {
            bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
            if (stopped())
                return;
            canvas = document.createElement('canvas');
            let side = 2200;
            let image = '';
            // Bound the JPEG before sending it to the free OCR endpoint.
            for (let attempt = 0; attempt < 5; attempt++) {
                const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
                canvas.width = Math.max(1, Math.round(bitmap.width * scale));
                canvas.height = Math.max(1, Math.round(bitmap.height * scale));
                const ctx = canvas.getContext('2d');
                if (!ctx)
                    throw new Error('Não foi possível preparar a foto.');
                ctx.fillStyle = '#fff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
                image = canvas.toDataURL('image/jpeg', 0.88);
                if ((image.length - image.indexOf(',') - 1) * 3 / 4 <= 900000)
                    break;
                side = Math.round(side * 0.78);
            }
            if ((image.length - image.indexOf(',') - 1) * 3 / 4 > 900000)
                throw new Error('A foto está muito grande. Aproxime a câmera da comanda e tente novamente.');
            bitmap.close();
            bitmap = undefined;
            if (stopped())
                return;
            setOcrStatus('Lendo sua comanda');
            const response = await fetch('/api/ocr', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image }), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(100000)]) });
            const result = await response.json() as {
                text: string;
                error?: string;
            };
            if (!response.ok)
                throw new Error(result.error || 'Não foi possível ler esta foto.');
            if (stopped())
                return;
            setOcrStatus('Organizando os dados');
            const parsed = parseComanda(result.text, activeStaff);
            if (!parsed.client && !parsed.description && parsed.priceCents === null)
                throw new Error('Não conseguimos separar os dados desta escrita. Tente outra foto ou preencha manualmente.');
            setRawText(result.text);
            setReview(true);
            setEditing(false);
            setWarnings(parsed.warnings);
            setDraft({ id: crypto.randomUUID(), date: parsed.date, time: parsed.time, description: parsed.description, client: parsed.client, staffId: parsed.staffId, contact: '', guardian: '', override: false, duration: parsed.duration, price: parsed.priceCents === null ? '' : (parsed.priceCents / 100).toFixed(2).replace('.', ',') });
        }
        catch (e: unknown) {
            if (!stopped())
                setOcrError(e instanceof Error && e.name === 'TimeoutError' ? 'O serviço demorou mais que o esperado. Tente novamente.' : errorMessage(e));
        }
        finally {
            bitmap?.close();
            if (canvas) {
                canvas.width = 0;
                canvas.height = 0;
            }
            if (job === ocrJob.current) {
                workerRef.current = null;
                setOcrStatus('');
                if (fileRef.current)
                    fileRef.current.value = '';
                if (cameraRef.current)
                    cameraRef.current.value = '';
            }
        }
    }
    const cancelReading = () => { ocrJob.current++; cancelledOcr.current = true; workerRef.current?.cancel?.(); workerRef.current = null; setOcrStatus(''); if (fileRef.current)
        fileRef.current.value = ''; if (cameraRef.current)
        cameraRef.current.value = ''; };
    const shown = (tab === 'history' ? bookings : bookings.filter(b => b.date === date)).filter(b => (filter === 'all' || b.staffId === filter) && (!searchQuery || foldSearch([b.client,b.description,b.staffName,b.guardian].join(' ')).includes(foldSearch(searchQuery))) && (historyState === 'all' || tab !== 'history' || (historyState==='outstanding'?b.status!=='cancelled'&&b.paidCents<b.priceCents:b.status === historyState || b.lifecycle === historyState)));
    const selectedPending = shown.filter(b => !['completed', 'no_show'].includes(b.lifecycle));
    const expected = data.summary?.expectedCents ?? selectedPending.reduce((s, b) => s + b.priceCents, 0);
    const missing = draft ? [!draft.client.trim() ? 'cliente' : '', !draft.description.trim() ? 'serviço' : '', moneyToCents(draft.price) === null ? 'valor' : '', !draft.date ? 'data' : '', !draft.time ? 'horário' : '', (!draft.staffId || compactBooking && !activeStaff.some(person => person.id === draft.staffId)) ? 'profissional' : ''].filter(Boolean) : [];
    const available: string[] = [];
    if (draft?.date && draft.staffId && draft.duration >= 5 && draftSchedule?.date===draft.date && draftSchedule.staffId===draft.staffId) {
        const h = draftSchedule.data.settings.staff[draft.staffId] || draftSchedule.data.settings;
        const start = minutes(h.open), end = minutes(h.close);
        const weekday = new Date(draft.date + 'T12:00:00Z').getUTCDay();
        if (start !== null && end !== null && h.days.includes(weekday))
            for (let m = start; m + draft.duration <= end; m += 15) {
                const time = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
                if(m<=suggestionCutoff(draft.date,clock))continue;
                const pauseStart = minutes(h.breakStart), pauseEnd = minutes(h.breakEnd);
                if (pauseStart !== null && pauseEnd !== null && m < pauseEnd && m + draft.duration > pauseStart)
                    continue;
                if (draftSchedule.data.blocks.some(b => b.date === draft.date && (!b.staffId || b.staffId === draft.staffId) && m < b.end && m + draft.duration > b.start))
                    continue;
                if (draftSchedule.data.busy.some(b => b.id !== draft.id && b.date === draft.date && b.staffId === draft.staffId && m < minutes(b.time)! + b.duration && m + draft.duration > minutes(b.time)!))
                    continue;
                available.push(time);
            }
    }
    if (pinOpen)
        return <ManagementLock onClose={() => setPinOpen(false)} onUnlocked={async () => { setPinOpen(false); setData(d => ({ ...d, admin: true })); if (pinTarget.current === 'register' && draft) {
            suspended.current = draft;
            setDraft(null);
        } await reload();navigate(pinTarget.current === 'history' ? 'history' : 'salon'); }}/>;
    return <>{launching&&<AppSplash ready={!loading||Boolean(loadError)} onComplete={completeLaunch}/>}<div className="app-shell" inert={launching} aria-hidden={launching||undefined}><header className="topbar"><button className="brand" onClick={() => navigate('agenda')} aria-label="Yuppie Hair, início"><Image unoptimized className="brand-wordmark" src="/brand/yuppie-hair-wordmark.svg" alt="Yuppie Hair" width={134} height={83}/></button>{data.role==='owner'&&<button className="management-entry" onClick={() => admin ? navigate('salon') : unlock()}><LockKeyhole size={17}/>{admin ? 'Gestão aberta' : 'Gestão'}</button>}</header><main ref={mainRef} className={'main-content '+(tab==='agenda'?'agenda-content':tab==='scan'?'comanda-content':'')} aria-label="Conteúdo do aplicativo"><PageTransition view={tab}>
 {refreshError&&<div className="form-error persistent-error" role="alert">{refreshError}<button className="text-button" onClick={()=>void reload().catch(e=>setRefreshError(errorMessage(e)))}>Tentar atualizar novamente</button></div>}
 {loading ? <div className="loading-state"><LoaderCircle className="spin" size={28}/><h2>Atualizando sua agenda</h2></div> : loadError ? <div className="empty-state"><AlertCircle size={32}/><h1>{loadError.includes('Entre na sua conta') ? 'Entre para continuar' : 'Não foi possível carregar'}</h1><p>{loadError}</p>{loadError.includes('Entre na sua conta') ? <a className="button primary" href="/signin-with-chatgpt?return_to=/" target="_top">Entrar na agenda</a> : <button className="button primary" onClick={() => void reload().catch(e => setLoadError(errorMessage(e)))}>Tentar novamente</button>}</div> : <>
 {tab === 'agenda' && <>{data.role==='owner'&&!staff.length&&!bookings.length&&<section className="notice onboarding"><div><strong>Vamos preparar sua agenda</strong><p>Cadastre o primeiro profissional ou entre na equipe de um salão existente.</p><button className="button primary" onClick={()=>admin?navigate('salon'):unlock()}>Configurar meu salão</button><button className="manual-link" onClick={()=>{setJoinOpen(true);setError('');}}>Entrar na equipe</button></div></section>}<div className="agenda-toolbar"><div className="page-intro"><div><h1>Agenda<span className="soft-dot">.</span></h1><p className="subtitle"><m.span key={date} initial={{opacity:0.6}} animate={{opacity:1}} transition={{duration:0.16}}>{longDate(date)} · {date.slice(0, 4)}</m.span></p></div><button className="icon-button" aria-label="Atualizar agenda" onClick={() => void reload().then(() => notify('Agenda atualizada.')).catch(e => notify(errorMessage(e)))}><RefreshCw size={20}/></button></div><div className="agenda-actions"><button className="button primary" onClick={newDraft}><Plus size={19}/> Agendar</button><FloatingPopover label={`Escolher outro dia: ${longDate(date)}`} triggerClassName="calendar-toggle" panelClassName="salon-calendar-popover" width={360} maxHeight={460} trigger={<><CalendarDays size={17} aria-hidden="true"/><span>{new Intl.DateTimeFormat('pt-BR', {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')).replaceAll('.', '').replace(' de ', ' ').replace(/^./, letter => letter.toUpperCase())}</span><ChevronRight size={16} aria-hidden="true"/></>}>{(close,open)=><AgendaCalendar today={serverDay} date={date} allowPast eventDates={data.calendarDates||[]} loadEvents={open} staffFilter={filter} refreshKey={data.updatedAt} onChange={value=>{selectAgendaDate(value);close();}}/>}</FloatingPopover></div></div><AgendaFilters staff={staff} value={filter} onChange={value => {setPage(0);setFilter(value);}} search={search} onSearch={value => {setPage(0);setSearch(value);}} summary={resultsReady ? <><strong>{data.summary?.pendingCount ?? selectedPending.length} {(data.summary?.pendingCount ?? selectedPending.length) === 1 ? 'pendente' : 'pendentes'}</strong> · <span>{money(expected)} em serviços</span></> : 'Atualizando resumo…'}/><ResultTransition date={date} filterKey={filter+'|'+search}>{!resultsReady&&<AnimatedStatus state="loading" className="quiet-note">Atualizando este dia…</AnimatedStatus>}{resultsReady&&!shown.length && <div className="empty-agenda"><CalendarDays size={32}/><h3>{search ? 'Nenhum resultado para esta busca' : filter === 'all' ? 'Nenhum atendimento neste dia' : 'Sem atendimentos para este profissional'}</h3><p>{search ? 'Tente outro nome ou serviço, ou limpe o campo de busca.' : 'Leia uma comanda ou use Agendar para preencher.'}</p></div>}<AgendaTimeline clock={clock} bookings={shown} hasMore={data.hasMore} onSelect={b => void showDetail(b)}/></ResultTransition><nav className="agenda-day-navigation" aria-label="Navegar entre dias"><button type="button" aria-label="Dia anterior" onClick={() => selectAgendaDate(shift(date, -1))}><ChevronRight size={16} className="previous-day-icon" aria-hidden="true"/>Anterior</button><button type="button" aria-label="Próximo dia" onClick={() => selectAgendaDate(shift(date, 1))}>Próxima<ChevronRight size={16} aria-hidden="true"/></button></nav><p className="quiet-note">Atualizada às {data.updatedAt ? new Date(data.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }) : '—'} · horário de Brasília · atualização automática</p></>}
 {tab === 'scan' && <><ComandaCapture stage={comandaStage({reading:Boolean(ocrStatus),review,hasDraft:Boolean(draft),confirmed:scanComplete})} status={ocrStatus} onCamera={() => cameraRef.current?.click()} onGallery={() => fileRef.current?.click()} onCancel={cancelReading}/><input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={e => void readPhoto(e.target.files?.[0])}/><input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/bmp" hidden onChange={e => void readPhoto(e.target.files?.[0])}/>{ocrError && <div className="form-error" role="alert"><p>{ocrError}</p></div>}<a className="privacy-link" href="/privacidade" target="_blank" rel="noopener noreferrer">Privacidade e uso dos dados</a></>}
 {tab === 'history' && admin && <div className="history-view"><HistoryControls date={historyFrom} today={serverDay} staff={staff} person={filter} state={historyState} search={search} onDate={value=>{setPage(0);setHistoryFrom(value);setHistoryTo(value);}} onPerson={value=>{setPage(0);setFilter(value);}} onState={value=>{setPage(0);setHistoryState(value);}} onSearch={value=>{setPage(0);setSearch(value);}}/><ResultTransition date={historyFrom} filterKey={filter+'|'+historyState+'|'+search}>{historyError?<p className="form-error" role="alert">{historyError}</p>:!resultsReady?<p role="status">{refreshError?'Corrija o problema e tente novamente.':'Atualizando este dia…'}</p>:<>{!shown.length ? <div className="empty-agenda"><History size={30}/><h3>Nenhum registro neste dia com esses filtros</h3></div> : <HistoryTimeline today={serverDay} clock={clock} bookings={shown} onSelect={b => void showDetail(b)}/>}</>}</ResultTransition><nav className="pagination history-day-nav" aria-label="Navegar entre dias do histórico"><button onClick={()=>{const next=shift(historyFrom,-1);setPage(0);setHistoryFrom(next);setHistoryTo(next);mainRef.current?.scrollTo({top:0});}}>Dia anterior</button><button onClick={()=>{const next=shift(historyFrom,1);setPage(0);setHistoryFrom(next);setHistoryTo(next);mainRef.current?.scrollTo({top:0});}}>Próximo dia</button></nav></div>}

 </>}
 {admin&&tab==='salon'&&!loading&&!loadError&&<div><SalonSettings today={serverDay} initialDraft={salonDraft} onDraftChange={setSalonDraft} onDirtyChange={dirty=>{salonDirty.current=dirty;}} staff={staff} onReload={async () => { await reload(); }} onLock={lock} notify={notify}/></div>}
 </PageTransition></main><LayoutGroup id="navigation"><nav className={'bottom-nav ' + (!admin ? 'operator-nav' : '')} aria-label="Navegação principal">{[{ id: 'agenda', label: 'Agenda', Icon: CalendarDays }, { id: 'scan', label: 'Comanda', Icon: ScanLine }, ...(admin ? [{ id: 'history', label: 'Histórico', Icon: History }, { id: 'salon', label: 'Salão', Icon: Users }] : [])].map(({ id, label, Icon }) => <button key={id} aria-current={tab === id ? 'page' : undefined} className={tab === id ? 'active' : ''} onClick={() => navigate(id)}><span className="nav-icon-motion">{tab===id&&<m.i className="navigation-indicator" layoutId="active-navigation" transition={{duration:0.2,ease:"easeOut"}} aria-hidden="true"/>}<Icon size={22}/></span>{label}</button>)}</nav></LayoutGroup><ActionFeedback message={detail?'':toast}/>
 <SheetPresence>{draft && <Sheet key="booking" className={compactBooking ? 'edit-booking-sheet' : ''} swipeDismiss={compactBooking} headerActions={compactBooking && editing ? <button className="sheet-header-edit" type="button" disabled={busy} onClick={returnFromEdit}><ChevronRight size={17} className="edit-back-icon" aria-hidden="true"/>Voltar</button> : undefined} title={review ? 'Confira sua comanda' : editing ? 'Editar agendamento' : 'Novo agendamento'} onClose={editing ? returnFromEdit : close}><form className={compactBooking ? 'fixed-edit-form' : undefined} onSubmit={e => { e.preventDefault(); void saveBooking(); }}><div ref={compactBooking ? bookingScrollRef : undefined} className={compactBooking ? 'edit-form-scroll' : undefined}>{!compactBooking && <div className="review-notice"><CheckCircle2 size={20}/><p>{review ? missing.length ? 'Complete ' + missing.join(', ') + ' para agendar.' : 'Confira o resumo e confirme o agendamento.' : 'Serviço personalizado, do jeito que foi combinado.'}</p></div>}{review && warnings.length > 0 && <details className="review-warnings" open><summary>Pontos para conferir ({warnings.length})</summary>{warnings.map(w => <p key={w}>{w}</p>)}</details>}{review&&<ComandaProgress stage="review"/>}<fieldset disabled={busy} className="booking-fields">{!compactBooking && <h3 className="form-section-title">{review ? 'Dados da comanda' : 'Quem será atendido?'}</h3>}<label>Cliente<input data-review-needed={review&&!draft.client.trim()||undefined} required maxLength={100} value={draft.client} onChange={e => updateDraft('client', e.target.value)} placeholder="Nome de quem fará o serviço"/></label><label>{compactBooking ? 'Serviço' : 'Descrição do serviço'}<textarea data-review-needed={review&&!draft.description.trim()||undefined} required rows={compactBooking ? 2 : 3} maxLength={2000} value={draft.description} onChange={e => updateDraft('description', e.target.value)} placeholder={compactBooking ? 'Ex.: corte e escova' : 'Descrição livre escrita na comanda'}/></label><div className={compactBooking ? 'edit-value-duration' : undefined}>
<label>{compactBooking ? 'Valor do serviço (R$)' : 'Valor combinado (R$)'}<span className={compactBooking ? 'edit-currency-input' : undefined}>{compactBooking && <span aria-hidden="true">R$</span>}<input data-review-needed={review&&moneyToCents(draft.price)===null||undefined} required inputMode="decimal" value={draft.price} onChange={e => updateDraft('price', e.target.value)} placeholder="0,00"/></span></label>
{compactBooking && <label>Duração (min)<span className="edit-duration-input"><input type="number" min={5} max={720} required value={draft.duration || ''} onChange={e => updateDraft('duration', Number(e.target.value))}/><span aria-hidden="true">min</span></span></label>}
</div>
{!compactBooking && <h3 className="form-section-title">Quando e com quem?</h3>}
{compactBooking ? <EditProfessionalPicker staff={activeStaff} value={draft.staffId} disabled={busy} onChange={value => updateDraft('staffId', value)}/> : <label>Profissional<select aria-label="Profissional" required value={draft.staffId} onChange={e => updateDraft('staffId', e.target.value)}><option value="">Selecione o profissional</option>{activeStaff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
<div className={compactBooking ? 'edit-schedule-grid' : 'booking-schedule-grid'} onFocus={() => { if (compactBooking) setBookingScheduleActive(true); }}>
    <label className="schedule-date">Data<input type="date" required value={draft.date} onChange={e => updateDraft('date', e.target.value)}/></label>
    {!compactBooking && <label className="schedule-duration">Duração (min)<input type="number" min={5} max={720} required value={draft.duration || ''} onChange={e => updateDraft('duration', Number(e.target.value))}/></label>}
    <label className="schedule-time">Horário<input type="time" required value={draft.time} onChange={e => updateDraft('time', e.target.value)}/></label>
    {draft.staffId&&availabilityState==='loading'&&<p className="small-note schedule-end" role="status">Consultando disponibilidade…</p>}{draft.staffId&&availabilityState==='error'&&<p className="form-error schedule-end" role="alert">Não foi possível consultar os horários. <button type="button" className="text-button" onClick={()=>setAvailabilityRetry(n=>n+1)}>Tentar novamente</button></p>}{clock===null&&<p className="small-note schedule-end" role="status">Sincronizando horário de Brasília…</p>}{draft.time && draft.duration > 0 && <p className="end-time schedule-end"><Clock3 size={17} aria-hidden="true"/><span>Término {compactBooking ? 'às' : 'previsto:'} <strong>{endTime(draft.time, draft.duration)}</strong></span></p>}
</div>
{review && warnings.some(w => w.startsWith('Duração')) && <p className="small-note">30 minutos é uma sugestão. Ajuste para o serviço real.</p>}
{(!compactBooking || bookingScheduleActive)&&draft.date&&draft.staffId&&draftSchedule?.date===draft.date&&draftSchedule?.staffId===draft.staffId&&!available.length&&<p className="notice">Não há sugestões livres para esta duração, profissional e dia. Escolha outra data ou duração; a gestão pode autorizar fora do expediente.</p>}{(!compactBooking || bookingScheduleActive) && available.length > 0 && <FloatingPopover label="Horários disponíveis" triggerClassName="floating-times-trigger" width={340} disabled={busy} trigger={<><span>Horários disponíveis</span><ChevronRight size={17} aria-hidden="true"/></>}>{close=><><p className="small-note">Disponibilidade para este profissional e dia. O horário é verificado novamente ao salvar.</p><div className="floating-time-options">{available.map(t=><button className={"chip "+(draft.time===t?"selected":"")} aria-pressed={draft.time===t} type="button" key={t} onClick={()=>{updateDraft('time',t);close();}}>{t}</button>)}</div></>}</FloatingPopover>}<AnimatedDetails className={compactBooking ? 'extra-fields edit-more-details' : 'extra-fields'} summary={<>{compactBooking ? <><ChevronRight size={18} aria-hidden="true"/><span>Mais detalhes<small>Contato e responsável</small></span></> : 'Contato e responsável · opcional'}</>}><label>Telefone ou WhatsApp<input type="tel" maxLength={30} value={draft.contact} onChange={e => updateDraft('contact', e.target.value)} placeholder="DDD e telefone"/></label><label>Responsável pelo cliente<input maxLength={100} value={draft.guardian} onChange={e => updateDraft('guardian', e.target.value)} placeholder="Para atendimento infantil, quando necessário"/></label>{admin && compactBooking && <label className="check-row"><input type="checkbox" checked={draft.override} onChange={e => updateDraft('override', e.target.checked)}/> Autorizar registro retroativo ou fora do expediente</label>}</AnimatedDetails>{admin && !compactBooking && <label className="check-row"><input type="checkbox" checked={draft.override} onChange={e => updateDraft('override', e.target.checked)}/> Autorizar registro retroativo ou fora do expediente</label>}</fieldset>{!activeStaff.length && <div className="notice"><div><strong>Cadastre um profissional para agendar.</strong><p>Os dados da comanda serão preservados.</p><button type="button" className="text-button" onClick={() => unlock('register')}>Desbloquear gestão e cadastrar</button></div></div>}{rawText && <><button className="text-button" type="button" onClick={() => setShowText(!showText)}><FileText size={16}/>{showText ? 'Ocultar texto lido' : 'Ver texto lido'}</button>{showText && <pre className="raw-text">{rawText}</pre>}</>}{error && <p className="form-error" role="alert">{error}</p>}{!compactBooking && <div className="booking-summary"><strong>{draft.client || 'Cliente pendente'}</strong><p>{draft.description || 'Serviço pendente'}</p><p>{draft.date ? longDate(draft.date) : 'Data pendente'} · {draft.time ? draft.time + '–' + endTime(draft.time, draft.duration) : 'Horário pendente'}</p><p>{staff.find(s => s.id === draft.staffId)?.name || 'Profissional pendente'} · {moneyToCents(draft.price) !== null ? money(moneyToCents(draft.price)!) : 'Valor pendente'}</p></div>}</div><div className="sheet-actions sticky-actions"><button className="button primary full" disabled={busy || missing.length > 0}>{busy ? <LoaderCircle className="spin" size={18}/> : <Check size={18}/>} {editing ? 'Salvar alterações' : compactBooking ? 'Agendar' : missing.length ? 'Complete os dados para agendar' : 'Confirmar agendamento'}</button></div></form></Sheet>}
 {detail && <Sheet key="detail" swipeDismiss={!refund} headerActions={!pay && !cancel && detail.status !== 'cancelled' && !['completed', 'no_show'].includes(detail.lifecycle) ? <button className="sheet-header-edit" type="button" disabled={busy} onClick={() => editBooking(detail)}><Pencil size={17} aria-hidden="true"/>Editar</button> : undefined} className={cancel ? 'cancel-sheet' : pay && !refund ? 'payment-sheet' : !pay && !cancel ? 'service-detail-sheet' : ''} title={pay ? refund ? 'Registrar estorno' : 'Registrar pagamento' : cancel ? 'Cancelar agendamento' : tab === 'history' ? 'Histórico do atendimento' : 'Atendimento'} onClose={close}><ActionFeedback message={toast} inline/>{error && <p className="form-error" role="alert">{error}</p>}{busy && <p role="status" className="notice">Salvando alteração…</p>}{!pay && !cancel ? <AppointmentDetail clock={clock} booking={detail} busy={busy} onPayment={() => openPayment()} onCancel={() => setCancel(true)} onState={state => void changeState(state)}><div className="detail-secondary-actions">{admin && detail.paidCents > 0 && <button className="manual-link" onClick={() => openPayment(true)}>Registrar estorno</button>}{admin && (detail.status === 'cancelled' || detail.lifecycle === 'no_show') && canRestoreOriginal(detail,clock) && <button className="manual-link" disabled={busy} onClick={() => { setBusy(true); void api('appointments', 'PATCH', { id: detail.id, version: detail.version, action: 'restore' }).then(async () => { setDetail(null); await saved('Agendamento recuperado.'); }).catch(e => setError(errorMessage(e))).finally(() => setBusy(false)); }}>Recuperar agendamento no horário original</button>}{admin&&(detail.status==='cancelled'||detail.lifecycle==='no_show')&&!canRestoreOriginal(detail,clock)&&<p className="small-note">O horário original já passou ou ainda está sendo sincronizado. Agende novamente em outro horário.</p>}{admin && (detail.status==='cancelled'||detail.lifecycle==='no_show') && <button className="manual-link" disabled={busy} onClick={()=>rebook(detail)}>Agendar novamente em outro horário</button>}{detail.status === 'cancelled' && detail.cancelReason && <p>Motivo: {detail.cancelReason}</p>}</div>{admin&&tab==='history'&&<LedgerHistory ledger={ledger} state={ledgerState} error={ledgerError} onRetry={()=>void showDetail(detail)} legacy={detail.status==='paid'} priceCents={detail.priceCents} staff={staff}/>}</AppointmentDetail> : cancel ? <CancelBooking booking={detail} busy={busy} reason={reason} onReason={setReason} onKeep={() => { setCancel(false); setReason(''); setError(''); }} onCancel={() => void finish('cancel')}/> : pay && !refund ? <PaymentForm booking={detail} busy={busy} amount={amount} method={payment} note={reason} onAmount={setAmount} onMethod={setPayment} onNote={setReason} onSubmit={() => void finish('pay')}/> : <RefundForm booking={detail} busy={busy} amount={amount} method={payment} note={reason} onAmount={setAmount} onMethod={setPayment} onNote={setReason} onSubmit={()=>void finish('refund')} onBack={()=>setPay(false)}/> }</Sheet>}
 {joinOpen && <Sheet key="join" title="Entrar na equipe" onClose={close}><form className="booking-fields" onSubmit={e => { e.preventDefault(); setBusy(true); void api('team', 'POST', { action: 'join', code: joinCode.trim() }).then(async () => { setJoinOpen(false); await reload(); notify('Conta vinculada ao salão.'); }).catch(e => setError(errorMessage(e))).finally(() => setBusy(false)); }}><p>Peça um convite ao responsável. Sua conta precisa estar sem registros próprios.</p><label>Convite de acesso<textarea required value={joinCode} onChange={e => setJoinCode(e.target.value)} autoComplete="off"/></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="button primary full" disabled={busy}>Aceitar convite e entrar</button></form></Sheet>}</SheetPresence>
 <SheetPresence>{confirmation&&<ConfirmAction key="confirmation" title={confirmation.title} message={confirmation.message} onConfirm={()=>answerConfirmation(true)} onCancel={()=>answerConfirmation(false)}/>}</SheetPresence>
 </div></>;
}
