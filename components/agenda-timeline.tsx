'use client';
import {AnimatePresence} from 'motion/react';
import {MotionRecord,AnimatedTag} from './motion-scenes';

import { ChevronRight, Clock3, CreditCard, Users } from 'lucide-react';
import { Booking, endTime, money } from '../lib/contracts';
import { scheduleState, scheduleNames } from '../lib/schedule-state.mjs';

export default function AgendaTimeline({ bookings, hasMore, onSelect, clock }: {
    bookings: Booking[];
    hasMore: boolean;
    clock: number | null;
    onSelect: (booking: Booking) => void;
}) {
    const groups = new Map<string, Booking[]>();
    for (const booking of bookings) {
        const records = groups.get(booking.time) || [];
        records.push(booking);
        groups.set(booking.time, records);
    }
    return <div className="agenda-hour-groups"><AnimatePresence>
        {Array.from(groups, ([time, records]) => <MotionRecord as="section" key={time} className="agenda-hour" label={`Atendimentos às ${time}`}>
            <h2><time>{time}</time><span>{records.length} {records.length === 1 ? 'atendimento' : 'atendimentos'}{hasMore ? ' nesta página' : ''}</span></h2>
            <ul className="agenda-hour-records"><AnimatePresence>
                {records.map((booking,index) => {
                    const cancelled = booking.status === 'cancelled';
                    const situation = scheduleState(booking, clock);
                    const payment = booking.priceCents === 0 ? 'Sem cobrança' : booking.paidCents >= booking.priceCents ? 'Pago' : booking.paidCents > 0 ? 'Pagamento parcial' : 'Pagamento pendente';
                    return <MotionRecord key={booking.id} index={index} revision={String(booking.version)}>
                        <button type="button" className="agenda-record" onClick={() => onSelect(booking)}>
                            <span className="agenda-record-heading"><strong className="agenda-client">{booking.client || 'Cliente não informado'}</strong><strong className="agenda-price">{money(booking.priceCents)}</strong><ChevronRight size={18} aria-hidden="true"/></span>
                            <span className="agenda-service">{booking.description}</span>
                            <span className="agenda-record-meta"><span><Users size={15} aria-hidden="true"/>{booking.staffName}</span><span><Clock3 size={15} aria-hidden="true"/>Até {endTime(booking.time, booking.duration)} · {booking.duration} min</span></span>
                            <span className="agenda-record-badges"><AnimatedTag value={situation} className={'agenda-badge ' + situation}>{scheduleNames[situation]}</AnimatedTag>{!cancelled && booking.lifecycle === 'confirmed' && <span className="agenda-badge presence-confirmed">Presença confirmada</span>}{!cancelled && <AnimatedTag value={payment} className={'agenda-badge payment ' + (booking.paidCents >= booking.priceCents ? 'received' : 'pending')}><CreditCard size={14} aria-hidden="true"/>{payment}</AnimatedTag>}</span>
                        </button>
                    </MotionRecord>;
                })}
            </AnimatePresence></ul>
        </MotionRecord>)}
    </AnimatePresence></div>;
}
