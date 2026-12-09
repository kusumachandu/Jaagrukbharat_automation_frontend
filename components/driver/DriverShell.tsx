"use client";

import { BRAND_NAME, SUPPORT_PHONE } from "@/lib/brand";
import { DRIVER_TEXT, DriverText } from "@/lib/driverText";

/** One line in both languages: Hindi first, the same thing in English underneath. */
function Both({ hi, en }: { hi: string; en: string }) {
  return (
    <>
      <span className="drv-hi">{hi}</span>
      <span className="drv-en">{en}</span>
    </>
  );
}

const keys = Object.keys(DRIVER_TEXT.en) as Array<keyof DriverText>;
/** Every message as Hindi + English, ready to place in the page. */
export const BOTH = Object.fromEntries(keys.map((k) => [k, <Both key={k} hi={DRIVER_TEXT.hi[k]} en={DRIVER_TEXT.en[k]} />])) as Record<
  keyof DriverText,
  React.ReactNode
>;
/** The same two languages on one line, for the few places that only take plain text (a picture's description, a placeholder). */
export const PLAIN = Object.fromEntries(keys.map((k) => [k, `${DRIVER_TEXT.hi[k]} / ${DRIVER_TEXT.en[k]}`])) as Record<keyof DriverText, string>;

export type DriverBoth = typeof BOTH;

/** Hindi and English are always shown together: nobody has to find a language button first. */
export function useDriverLang(): { t: DriverBoth; plain: typeof PLAIN } {
  return { t: BOTH, plain: PLAIN };
}

/** The frame of every driver screen: both partners' logos, the language switch, and a way to call for help. */
export function DriverShell({ t, children }: { t: DriverBoth; children: React.ReactNode }) {
  return (
    <div className="jbs drv">
      <div className="wrap">
        <header className="drv-brands" data-testid="partner-logos">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="eicher" src="/eicher-logo.png" alt="Eicher" />
          <span className="drv-sep" aria-hidden />
          <span className="drv-jb">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/jb-logo.webp" alt="" />
            {BRAND_NAME}
          </span>
        </header>
        {children}
        <a className="drv-call" data-testid="call-help" href={`tel:${SUPPORT_PHONE}`}>
          📞 {t.call}
          <b>{SUPPORT_PHONE}</b>
        </a>
      </div>
    </div>
  );
}

export function DriverMessage({ icon, title, body, children }: { icon: string; title: React.ReactNode; body?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="card drv-msg">
      <div className="drv-icon" aria-hidden>
        {icon}
      </div>
      <h1>{title}</h1>
      {body && <p>{body}</p>}
      {children}
    </div>
  );
}
