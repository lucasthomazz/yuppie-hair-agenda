'use client';
import {AnimatePresence} from 'motion/react';
import {MotionRecord,AnimatedTag} from './motion-scenes';

import { CheckCircle2, Clock3, CreditCard, Users, XCircle } from 'lucide-react';
import { Booking, day, longDate, money, shift } from '../lib/contracts';
import { scheduleState, scheduleNames } from '../lib/schedule-state.mjs';

function dateLabel(date: string, today: string) {
    if (date === today) return `Hoje, ${longDate(date)}`;
    if (date === shift(today, -1)) return `Ontem, ${longDate(date)}`;
    const weekday = new Date(date + 'T12:00:00Z').toLocaleDateString('pt-BR', {
        weekday: 'long', timeZone: 'America/Sao_Paulo',
    }).replace('-feira', '');
    return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${longDate(date)}`;
}

export default function HistoryTimeline({ bookings, onSelect, clock, today=day() }: {
    bookings: Booking[];
    clock: number | null;
    today?:string;
    onSelect: (booking: Booking) => void;
}) {
    const groups = new Map<string, Booking[]>();
    for (const booking of bookings) {
        const records = groups.get(booking.date) || [];
        records.push(booking);
        groups.set(booking.date, records);
    }
    return <div className="history-timeline"><AnimatePresence>
        {Array.from(groups, ([date, records]) => <MotionRecord as="section" className="history-day" key={date} label={dateLabel(date, today)}>
            <ul className="history-records"><AnimatePresence>
                {records.map((booking,index) => {
                    const cancelled = booking.status === 'cancelled';
                    const outstanding = Math.max(0, booking.priceCents - booking.paidCents);
                    const completed = !cancelled && booking.lifecycle === 'completed';
                    const received = booking.paidCents > 0 && outstanding === 0;
                    const StateIcon = cancelled || booking.lifecycle === 'no_show' ? XCircle : completed ? CheckCircle2 : Clock3;
                    return <MotionRecord key={booking.id} index={index} revision={String(booking.version)}>
                        <button type="button" className="history-record" onClick={() => onSelect(booking)}>
                            <span className="history-record-heading">
                                <strong className="history-client">{booking.client || 'Cliente não informado'}</strong>
                                <strong className="history-total">{money(booking.priceCents)}</strong>
                            </span>
                            <span className="history-service">{booking.description}</span>
                            <span className="history-meta">
                                <span><Clock3 size={16} aria-hidden="true"/><time dateTime={`${date}T${booking.time}`}>{booking.time}</time></span>
                                <span><Users size={16} aria-hidden="true"/>{booking.staffName}</span>
                            </span>
                            <span className="history-badges">
                                <AnimatedTag value={scheduleState(booking,clock)} className={'history-badge ' + (cancelled ? 'cancelled' : completed ? 'completed' : 'neutral')}><StateIcon size={15} aria-hidden="true"/>{scheduleNames[scheduleState(booking, clock)]}</AnimatedTag>
                                {!cancelled && <AnimatedTag value={`${booking.paidCents}|${outstanding}`} className={'history-badge ' + (outstanding > 0 ? 'outstanding' : 'received')}>
                                    {outstanding > 0 ? <Clock3 size={15} aria-hidden="true"/> : <CreditCard size={15} aria-hidden="true"/>}
                                    {outstanding > 0 ? booking.paidCents > 0 ? 'Pagamento parcial' : 'A receber' : received ? 'Recebido' : 'Sem cobrança'}
                                </AnimatedTag>}
                            </span>
                            <span className="history-balances">
                                <span>Recebido <strong>{money(booking.paidCents)}</strong></span>
                                {!cancelled && <span>A receber <strong>{money(outstanding)}</strong></span>}
                            </span>
                        </button>
                    </MotionRecord>;
                })}
            </AnimatePresence></ul>
        </MotionRecord>)}
    </AnimatePresence></div>;
}
