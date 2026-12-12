'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaWhatsapp } from 'react-icons/fa';
import { LuCheck, LuCopy, LuPhoneCall } from 'react-icons/lu';
import { Modal } from '@/components/admin/ui';
import { telHref, whatsappHref } from '@/utils/contactLinks';

/** How long a calling app gets to open before we show the call box instead. */
const APP_OPEN_MS = 1200;

async function copyText(text: string): Promise<boolean> {
    try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/**
 * A `tel:` link does nothing at all on a computer with no calling app (or where Windows has
 * Chrome itself set for TEL), and the browser never tells the page. An app or the browser's
 * "open this app?" prompt takes the focus away from the page, so when the page was not away
 * shortly after the click, the call box is shown. Being away for an instant does not count:
 * with Chrome set for TEL, a tab flashes open and shut in about 10 ms.
 */
function useCall(phone?: string) {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const stop = useRef<(() => void) | null>(null);
    useEffect(() => () => stop.current?.(), []);

    const copy = useCallback(async () => setCopied(await copyText(String(phone || '').trim())), [phone]);
    const close = useCallback(() => setOpen(false), []);

    // The link itself is left alone, so a calling app that is set up opens straight away.
    const onClick = () => {
        stop.current?.();
        setCopied(false);
        void copy();
        const started = Date.now();
        let awayTicks = 0;
        const timer = setInterval(() => {
            const away = document.hidden || !document.hasFocus();
            if (away) awayTicks += 1;
            if (Date.now() - started < APP_OPEN_MS) return;
            stop.current?.();
            if (!away && awayTicks < 3) setOpen(true);
        }, 100);
        stop.current = () => { clearInterval(timer); stop.current = null; };
    };

    const box = open ? createPortal(
        // Portal clicks still bubble through React, so keep them away from the row or card behind.
        <div onClick={(e) => e.stopPropagation()}>
            <Modal open onClose={close} width="max-w-sm" title="Call customer" subtitle="If your calling app did not open, call from here.">
                <p className="select-all text-center text-2xl font-bold tabular-nums tracking-wide text-gray-900">{phone}</p>
                <p className="mt-1 h-5 text-center text-xs font-medium text-green-700">{copied ? 'Number copied. Paste it in your calling app.' : ''}</p>
                <div className="mt-3 grid gap-2">
                    <a href={whatsappHref(phone)} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700">
                        <FaWhatsapp size={17} /> Call on WhatsApp
                    </a>
                    <button type="button" onClick={copy}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50">
                        {copied ? <LuCheck size={16} /> : <LuCopy size={16} />} {copied ? 'Copied' : 'Copy number'}
                    </button>
                </div>
                <p className="mt-4 text-xs text-gray-500">To open your calling app with one click, choose it for TEL in Windows Settings → Apps → Default apps.</p>
            </Modal>
        </div>,
        document.body,
    ) : null;

    return { onClick, box };
}

/** A phone number that calls when clicked: opens the calling app, or the call box when there is none. */
export function PhoneLink({ phone, className = '' }: { phone?: string; className?: string }) {
    const { onClick, box } = useCall(phone);
    const href = telHref(phone);
    if (!href) return <>{phone || ''}</>;
    return (
        <>
            <a href={href} onClick={onClick} title={`Call ${phone}`} className={`hover:text-[var(--color-primary)] hover:underline ${className}`}>{phone}</a>
            {box}
        </>
    );
}

/** Call and WhatsApp buttons for a customer. Nothing when there is no usable number. */
export function ContactButtons({ phone, className = '' }: { phone?: string; className?: string }) {
    const { onClick, box } = useCall(phone);
    const call = telHref(phone);
    if (!call) return null;
    const btn = 'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition';
    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            <a href={call} onClick={onClick} title={`Call ${phone}`} className={`${btn} border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100`}>
                <LuPhoneCall size={14} /> Call
            </a>
            <a href={whatsappHref(phone)} target="_blank" rel="noopener noreferrer" title={`WhatsApp ${phone}`}
                className={`${btn} border-green-200 bg-green-50 text-green-700 hover:bg-green-100`}>
                <FaWhatsapp size={14} /> WhatsApp
            </a>
            {box}
        </div>
    );
}
