'use client';
import { AnimatePresence } from 'motion/react';
import type { ReactNode } from 'react';

export default function SheetPresence({children}:{children:ReactNode}) {
    return <AnimatePresence initial={false} mode="wait">{children}</AnimatePresence>;
}
