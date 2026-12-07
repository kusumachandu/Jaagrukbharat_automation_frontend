"use client";

import { useEffect, useState } from "react";
import { BRAND_NAME, SUPPORT_PHONE } from "@/lib/brand";
import { DRIVER_TEXT, DriverText, Lang } from "@/lib/driverText";

const LANG_KEY = "jb-driver-lang";

/** Hindi unless the driver chose English before on this phone. */
export function useDriverLang(): { lang: Lang; t: DriverText; toggle: () => void } {
  const [lang, setLang] = useState<Lang>("hi");
  useEffect(() => {
    try {
      if (window.localStorage.getItem(LANG_KEY) === "en") setLang("en");
    } catch {
      /* storage blocked: stay in Hindi */
    }
  }, []);
  const toggle = () => {
    const next: Lang = lang === "hi" ? "en" : "hi";
    setLang(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      /* not remembered, that is all */
    }
  };
  return { lang, t: DRIVER_TEXT[lang], toggle };
}

/** The frame of every driver screen: both partners' logos, the language switch, and a way to call for help. */
export function DriverShell({
  lang,
  t,
  toggle,
  children,
}: {
  lang: Lang;
  t: DriverText;
  toggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="jbs drv" lang={lang}>
      <div className="wrap">
        <div className="drv-lang">
          <button type="button" data-testid="lang-toggle" onClick={toggle}>
            {t.switchTo}
          </button>
        </div>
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

export function DriverMessage({ icon, title, body, children }: { icon: string; title: string; body?: string; children?: React.ReactNode }) {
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
