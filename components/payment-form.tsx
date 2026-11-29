'use client';
import AnimatedDetails from './animated-details';
import { Banknote, CreditCard, QrCode, PlusCircle, ChevronRight } from 'lucide-react';
import { Booking, money } from '../lib/contracts';
import { moneyToCents } from '../lib/domain.mjs';

const methods = [
    { id: 'pix', label: 'Pix', Icon: QrCode },
    { id: 'cash', label: 'Dinheiro', Icon: Banknote },
    { id: 'debit', label: 'Débito', Icon: CreditCard },
    { id: 'credit', label: 'Crédito', Icon: CreditCard },
];

export default function PaymentForm({ booking, busy, amount, method, note, onAmount, onMethod, onNote, onSubmit }: {
    booking: Booking; busy: boolean; amount: string; method: string; note: string;
    onAmount: (value: string) => void; onMethod: (value: string) => void;
    onNote: (value: string) => void; onSubmit: () => void;
}) {
    const balance = Math.max(0, booking.priceCents - booking.paidCents);
    const cents = moneyToCents(amount);
    const invalid = cents === null || cents <= 0 || cents > balance;
    return <form className="payment-form" onSubmit={event => { event.preventDefault(); if (!busy && method && !invalid) onSubmit(); }}>
        <div className="payment-scroll">
            <div className="service-identity"><h3>{booking.client || 'Cliente não informado'}</h3><p>{booking.description}</p></div>
            <fieldset disabled={busy}>
                <label className="payment-amount-label" htmlFor="payment-amount">Valor recebido</label>
                <div className="payment-amount"><span aria-hidden="true">R$</span><input id="payment-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={event => onAmount(event.target.value)} aria-describedby="payment-balance payment-amount-error" aria-invalid={amount !== '' && invalid}/></div>
                <p id="payment-balance" className="payment-balance">Recebido: <strong>{money(booking.paidCents)}</strong><span aria-hidden="true"> · </span>Restante: <strong>{money(balance)}</strong></p>
                <p id="payment-amount-error" className="payment-validation" role={amount !== '' && invalid ? 'status' : undefined}>{amount !== '' && invalid ? cents !== null && cents > balance ? 'O valor não pode ultrapassar o saldo restante.' : 'Informe um valor maior que zero.' : ''}</p>
                <h3 id="payment-method-label">Como o cliente pagou?</h3>
                <div className="payment-methods" role="group" aria-labelledby="payment-method-label">{methods.map(({ id, label, Icon }) => <button type="button" key={id} aria-pressed={method === id} onClick={() => onMethod(id)}><Icon size={25} aria-hidden="true"/><span>{label}</span></button>)}</div>
                <AnimatedDetails className="payment-note" summary={<><PlusCircle size={20} aria-hidden="true"/><span>Adicionar observação</span><ChevronRight size={18} aria-hidden="true"/></>}><label>Observação opcional<textarea maxLength={300} rows={2} value={note} onChange={event => onNote(event.target.value)} placeholder="Ex.: sinal ou primeira parte"/></label></AnimatedDetails>
            </fieldset>
        </div>
        <div className="payment-footer"><p className="payment-hint" role="status">{!method ? 'Escolha a forma de pagamento para confirmar.' : !invalid ? `Forma de pagamento: ${methods.find(item => item.id === method)?.label}.` : 'Confira o valor recebido para confirmar.'}</p><button className="button primary full" disabled={busy || !method || invalid}>{busy ? 'Registrando…' : 'Confirmar pagamento'}</button><p className="payment-footnote">Registrar não finaliza o atendimento.</p></div>
    </form>;
}
