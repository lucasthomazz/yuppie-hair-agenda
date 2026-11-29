'use client';
import { useEffect, useState } from 'react';
import { elapsedServerMinute } from './schedule-state.mjs';
import { api } from './contracts';

export function useSalonClock() {
    const [minute, setMinute] = useState<number | null>(null);
    useEffect(() => {
        let active = true;
        let anchor: { epoch: number; performance: number } | null = null;
        let syncing = false;
        const update = () => {
            if (active && anchor) setMinute(elapsedServerMinute(anchor.epoch, anchor.performance, performance.now()));
        };
        const sync = async () => {
            if (syncing) return;
            syncing = true;
            try {
                const result = await api<{ now: string }>('clock');
                const epoch = Date.parse(result.now);
                if (active && Number.isFinite(epoch)) { anchor = { epoch, performance: performance.now() }; update(); }
            } catch { /* Retain the last server anchor during temporary connection loss. */ }
            finally { syncing = false; }
        };
        const focus = () => { update(); void sync(); };
        const visible = () => { if (document.visibilityState === 'visible') focus(); };
        void sync();
        const interval = setInterval(update, 1000);
        const resync = setInterval(() => { if (document.visibilityState === 'visible') void sync(); }, 60000);
        window.addEventListener('focus', focus);
        document.addEventListener('visibilitychange', visible);
        return () => {
            active = false; clearInterval(interval); clearInterval(resync);
            window.removeEventListener('focus', focus);
            document.removeEventListener('visibilitychange', visible);
        };
    }, []);
    return minute;
}
