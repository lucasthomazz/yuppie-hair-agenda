'use client';
import AnimatedDetails from './animated-details';
import { CalendarDays, Clock3, Users, Scissors, PlusCircle, ChevronDown } from 'lucide-react';
import { Booking, endTime, money } from '../lib/contracts';

export default function CancelBooking({ booking, busy, reason, onReason, onKeep, onCancel }: {
    booking: Booking; busy: boolean; reason: string; onReason: (value: string) => void;
    onKeep: () => void; onCancel: () => void;
}) {
    const date = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(booking.date + 'T12:00:00Z')).replaceAll(' de ', ' ').replaceAll('.', '');
    return <form className="cancel-form" onSubmit={event => { event.preventDefault(); if (!busy) onCancel(); }}>
        <div className="cancel-scroll">
            <div className="cancel-identity"><span className="cancel-avatar"><Scissors size={25} aria-hidden="true"/></span><div><h3>{booking.client || 'Cliente não informado'}</h3><p>{booking.description}</p></div></div>
            <div className="cancel-metadata"><p><CalendarDays size={18} aria-hidden="true"/><span>{date}</span></p><p><Clock3 size={18} aria-hidden="true"/><span>{booking.time}–{endTime(booking.time, booking.duration)}</span></p><p><Users size={18} aria-hidden="true"/><span>{booking.staffName}</span></p></div>
            <div className="cancel-explanation"><h3>Deseja cancelar este agendamento?</h3><p>O horário ficará disponível para outro cliente. O registro será mantido no histórico.</p></div>
            {booking.paidCents > 0 && <p className="cancel-receipt">Já recebido: <strong>{money(booking.paidCents)}</strong>. O cancelamento não estorna esse valor automaticamente.</p>}
            <fieldset disabled={busy}><AnimatedDetails className="cancel-reason" summary={<><PlusCircle size={21} aria-hidden="true"/><span>Adicionar motivo <small>(opcional)</small></span><ChevronDown size={18} aria-hidden="true"/></>}><label>Motivo do cancelamento<textarea rows={2} maxLength={300} value={reason} onChange={event => onReason(event.target.value)} placeholder="Escreva o motivo, se desejar"/></label></AnimatedDetails></fieldset>
        </div>
        <div className="cancel-footer"><button type="button" className="button secondary" disabled={busy} onClick={onKeep}>Manter</button><button type="submit" className="button danger" disabled={busy}>{busy ? 'Cancelando…' : 'Cancelar'}</button></div>
    </form>;
}
