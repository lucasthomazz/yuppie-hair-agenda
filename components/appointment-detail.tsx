'use client';

import { type ReactNode } from 'react';
import FloatingPopover from './floating-popover';
import {AnimatedTag} from './motion-scenes';
import { CalendarDays, Check, ChevronDown, Users, Wallet } from 'lucide-react';
import { Booking, endTime, Lifecycle, longDate, money } from '../lib/contracts';
import { canFinishService, scheduleState, scheduleNames } from '../lib/schedule-state.mjs';

export default function AppointmentDetail({ booking, busy, onPayment, onCancel, onState, clock, children }: {
    booking: Booking;
    busy: boolean;
    clock: number | null;
    onPayment: () => void;
    onCancel: () => void;
    onState: (state: Lifecycle) => void;
    children?: ReactNode;
}) {
    const cancelled = booking.status === 'cancelled';
    const active = !cancelled && !['completed', 'no_show'].includes(booking.lifecycle);
    const balance = Math.max(0, booking.priceCents - booking.paidCents);
    const paymentComplete = balance === 0;
    const situation = scheduleState(booking, clock);
    const canFinish = canFinishService(booking, clock);
    const canUpdatePresence = active && ['booked', 'confirmed', 'delayed'].includes(booking.lifecycle);
    function updatePresence(state: Lifecycle, close: () => void) {
        if (busy) return;
        close();
        onState(state);
    }
    return <div className="appointment-detail">
        <div className="service-identity">
            <h3>{booking.client || 'Cliente não informado'}</h3>
            <p>{booking.description}</p>
            <div className="service-state-row">
                <AnimatedTag value={situation} className={'detail-state ' + situation}>{scheduleNames[situation]}</AnimatedTag>
                {canUpdatePresence && <FloatingPopover label="Atualizar presença" triggerClassName="floating-presence-trigger" width={240} disabled={busy} trigger={<>Presença<ChevronDown size={15} aria-hidden="true"/></>}>{close=><>
                    {booking.lifecycle !== 'confirmed' && <button type="button" className="floating-presence-option" disabled={busy} onClick={() => updatePresence('confirmed',close)}>Confirmar presença</button>}
                    {booking.lifecycle !== 'delayed' && <button type="button" className="floating-presence-option" disabled={busy} onClick={() => updatePresence('delayed',close)}>Cliente atrasado</button>}
                    <button type="button" className="floating-presence-option" disabled={busy} onClick={() => updatePresence('no_show',close)}>Não compareceu</button>
                </>}</FloatingPopover>}
            </div>
            {booking.lifecycle === 'confirmed' && !cancelled && <span className="detail-state presence-confirmed">Presença confirmada</span>}
            {active && <p className="clock-note">Horário de Brasília · a situação automática não finaliza o atendimento.</p>}
        </div>
        <div className="service-metadata">
            <p><CalendarDays size={20} aria-hidden="true"/><span>{longDate(booking.date)} de {booking.date.slice(0, 4)} · {booking.time}–{endTime(booking.time, booking.duration)}</span></p>
            <p><Users size={20} aria-hidden="true"/><span>{booking.staffName}</span></p>
            {booking.guardian && <p><span>Responsável: {booking.guardian}</span></p>}
            {booking.contact && <p><span>Contato: {booking.contact}</span></p>}
        </div>
        <section className="service-payment" aria-label="Resumo do pagamento">
            <div className={'service-balance ' + (paymentComplete ? 'settled' : '')}>
                <strong>{cancelled ? 'Cancelado' : booking.priceCents === 0 ? 'Sem cobrança' : paymentComplete ? 'Pagamento recebido' : booking.paidCents > 0 ? 'Pagamento parcial' : 'Pagamento pendente'}</strong>
                <strong>{money(cancelled || paymentComplete ? booking.paidCents : balance)}</strong>
            </div>
            <p className="service-totals">Recebido: <strong>{money(booking.paidCents)}</strong> · Total: {money(booking.priceCents)}</p>
            {!cancelled && balance > 0 && (<button className="button primary full" type="button" disabled={busy} onClick={onPayment}><Wallet size={19} aria-hidden="true"/>Registrar pagamento</button>)}
        </section>
        {active && <div className="service-actions">
            {!canFinish && ['booked', 'confirmed', 'delayed'].includes(booking.lifecycle) && <button className="button primary full" type="button" disabled={busy} onClick={() => onState('ongoing')}>{booking.lifecycle === 'delayed' ? 'Cliente chegou · iniciar atendimento' : 'Registrar início do atendimento'}</button>}
            {canFinish && <>
                <button className="button primary full complete-service" type="button" disabled={busy || !paymentComplete} aria-describedby={!paymentComplete ? 'completion-payment-hint' : undefined} onClick={() => onState('completed')}><Check size={19} aria-hidden="true"/>Finalizar atendimento</button>
                {!paymentComplete && <p id="completion-payment-hint" className="completion-payment-hint">Receba o valor total para finalizar.</p>}
            </>}
            <button className="button full cancel-service" type="button" disabled={busy} onClick={onCancel}>Cancelar agendamento</button>
        </div>}
        {children}
    </div>;
}
