const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

// Civil minutes let appointment dates and the authoritative clock share the same zone.
export function brasiliaMinute(epochMs) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(epochMs)).map(part => [part.type, part.value]));
    return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second)) / 60000;
}
export function elapsedServerMinute(epochMs, anchorPerformance, currentPerformance) {
    return Math.floor(brasiliaMinute(epochMs + currentPerformance - anchorPerformance));
}
function startMinute(booking) {
    const [year, month, date] = booking.date.split('-').map(Number);
    const [hour, minute] = booking.time.split(':').map(Number);
    return Date.UTC(year, month - 1, date, hour, minute) / 60000;
}
export const scheduleNames = {
    booked: 'Agendado', soon: 'Começa em breve', ongoing: 'Em atendimento',
    awaiting_completion: 'Aguardando finalização', delayed: 'Atrasado',
    completed: 'Concluído', no_show: 'Não compareceu', cancelled: 'Cancelado', syncing: 'Sincronizando horário',
};
export function scheduleState(booking, clock) {
    if (booking.status === 'cancelled') return 'cancelled';
    if (booking.status === 'paid' || booking.lifecycle === 'completed') return 'completed';
    if (booking.lifecycle === 'no_show' || booking.lifecycle === 'delayed') return booking.lifecycle;
    if (clock === null) return booking.lifecycle === 'ongoing' ? 'ongoing' : 'syncing';
    const start = startMinute(booking);
    if (clock >= start + booking.duration) return 'awaiting_completion';
    if (booking.lifecycle === 'ongoing' || clock >= start) return 'ongoing';
    return clock >= start - 5 ? 'soon' : 'booked';
}
export function canFinishService(booking, clock) {
    if (booking.status === 'cancelled' || booking.status === 'paid' || ['completed','no_show','delayed'].includes(booking.lifecycle)) return false;
    return booking.lifecycle === 'ongoing' || clock !== null && clock >= startMinute(booking);
}
