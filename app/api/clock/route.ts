import { reply } from '../../../lib/server';

export const dynamic = 'force-dynamic';

export function GET() {
    return reply({ now: new Date().toISOString(), timeZone: 'America/Sao_Paulo' });
}
