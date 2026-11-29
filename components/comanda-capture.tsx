'use client';
import AnimatedDetails from './animated-details';
import ComandaProgress, {type ComandaStage} from './comanda-progress';
import {AnimatedStatus} from './motion-scenes';
import { Camera, ImagePlus, ChevronDown, LoaderCircle, FileScan, Lightbulb } from 'lucide-react';

export default function ComandaCapture({ status, stage='capture', onCamera, onGallery, onCancel }: {
    status: string; stage?:ComandaStage; onCamera: () => void; onGallery: () => void; onCancel: () => void;
}) {
    return <section className="comanda-capture" aria-label="Ler e conferir comanda">
        <header><h1>Ler comanda<span className="soft-dot">.</span></h1><p>Fotografe o papel. Confira antes de agendar.</p></header>
        <div className="comanda-capture-panel" data-reading={Boolean(status)||undefined}><FileScan className="comanda-scan-icon" size={96} strokeWidth={1.3} aria-hidden="true"/><h2>{stage==='booked'?'Agendamento criado.':stage==='review'?'Confira os dados da comanda.':'Comece pela foto da comanda.'}</h2><p>{stage==='booked'?'Sua comanda já está na agenda. Você pode ler outra foto.':'Cliente, serviço e valor são preenchidos para você.'}</p>
        {status ? <div className="comanda-reading"><LoaderCircle className="spin" size={24} aria-hidden="true"/><AnimatedStatus state={status} className="comanda-reading-status">{status}</AnimatedStatus><p>Aguarde a leitura. Você pode cancelar.</p><button className="button secondary full" onClick={onCancel}>Cancelar leitura</button></div> : <div className="comanda-capture-actions"><button className="button primary full" onClick={onCamera}><Camera size={22} aria-hidden="true"/>Fotografar comanda</button><button className="button secondary full" onClick={onGallery}><ImagePlus size={22} aria-hidden="true"/>Escolher da galeria</button></div>}
        </div>
        <ComandaProgress stage={stage}/>
        <p className="comanda-review-hint">Você pode corrigir os dados antes de confirmar.</p>
        <AnimatedDetails className="comanda-photo-tips" summary={<><Lightbulb size={23} aria-hidden="true"/><span>Como tirar uma boa foto?</span><ChevronDown size={19} aria-hidden="true"/></>}><ul><li>Use boa luz e mantenha o papel plano.</li><li>Inclua a comanda inteira, sem cortar as bordas.</li><li>Confira a leitura da escrita à mão e complete os dados que faltarem.</li></ul></AnimatedDetails>
    </section>;
}
