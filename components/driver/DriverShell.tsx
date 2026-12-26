"use client";

import { BRAND_NAME, SUPPORT_PHONE } from "@/lib/brand";
import { AYUSHMAN_TEXT, DRIVER_TEXT, isEligibilityCampaign } from "@/lib/driverText";

/** One line in both languages: Hindi first, the same thing in English underneath. */
function Both({ hi, en }: { hi: string; en: string }) {
  return (
    <>
      <span className="drv-hi">{hi}</span>
      <span className="drv-en">{en}</span>
    </>
  );
}

type Key = keyof typeof DRIVER_TEXT.en;
const keys = Object.keys(DRIVER_TEXT.en) as Key[];

export type DriverBoth = Record<Key, React.ReactNode>;
type DriverPlain = Record<Key, string>;

/**
 * Every message as Hindi + English, ready to place in the page; and the same two on one line, for the few places that
 * only take plain text (a picture's description, a placeholder).
 */
function build(text: typeof DRIVER_TEXT): { t: DriverBoth; plain: DriverPlain } {
  return {
    t: Object.fromEntries(keys.map((k) => [k, <Both key={k} hi={text.hi[k]} en={text.en[k]} />])) as DriverBoth,
    plain: Object.fromEntries(keys.map((k) => [k, `${text.hi[k]} / ${text.en[k]}`])) as DriverPlain,
  };
}

const ABHA = build(DRIVER_TEXT);
const AYUSHMAN = build(AYUSHMAN_TEXT);

/** Hindi and English are always shown together: nobody has to find a language button first. */
export function useDriverLang(campaign?: string): { t: DriverBoth; plain: DriverPlain } {
  return isEligibilityCampaign(campaign) ? AYUSHMAN : ABHA;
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
