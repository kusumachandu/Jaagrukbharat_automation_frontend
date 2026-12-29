"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { fieldErrorsOf, publicStart, PublicReviewForm, PublicStartView } from "@/lib/public-api";
import { isEligibilityCampaign, plainReason } from "@/lib/driverText";
import { DriverMessage, DriverShell, useDriverLang } from "./DriverShell";

const MASKED = 8;
const DOT = "•";

/**
 * The Aadhaar box: the first 8 digits are hidden as dots and the last 4 stay visible; the eye shows all 12 so the
 * driver can check what they wrote. The real digits are kept apart from what the box displays.
 */
function AadhaarBox({
  value,
  onChange,
  bad,
  placeholder,
  label,
  show,
  hide,
}: {
  value: string;
  onChange: (digits: string) => void;
  bad: boolean;
  placeholder: string;
  label: string;
  show: string;
  hide: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const shown = revealed ? value : DOT.repeat(Math.min(value.length, MASKED)) + value.slice(MASKED);

  function typed(text: string) {
    let next: string;
    if (revealed || !text.includes(DOT)) next = text.replace(/\D/g, "");
    // Dots in the box: typing goes on the end, deleting takes from the end.
    else if (text.length <= shown.length) next = value.slice(0, text.length);
    else next = value + text.slice(shown.length).replace(/\D/g, "");
    onChange(next.slice(0, 12));
  }

  return (
    <div className="drv-eye">
      <input
        id="drv-aadhaarNumber"
        data-testid="input-aadhaarNumber"
        className={`drv-input${bad ? " bad" : ""}`}
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        value={shown}
        onChange={(e) => typed(e.target.value)}
        onFocus={(e) => {
          const el = e.target;
          setTimeout(() => el.setSelectionRange(el.value.length, el.value.length), 0);
        }}
      />
      <button
        type="button"
        data-testid="toggle-aadhaar"
        className="drv-eye-btn"
        aria-label={label}
        aria-pressed={revealed}
        title={revealed ? hide : show}
        onClick={() => setRevealed((r) => !r)}
      >
        {revealed ? "🙈" : "👁️"}
      </button>
    </div>
  );
}

const WAIT_RETRY_MS = 15_000;
// The questions of each campaign's workflow that the driver can see or change.
const ABHA_KEYS = ["aadhaarNumber", "mobile"];
const AYUSHMAN_KEYS = ["aadhaarNumber", "mobileNumber", "state"];
type Key = string;

const isWaiting = (e: unknown) => e instanceof ApiError && !!(e.body as { waiting?: boolean } | undefined)?.waiting;

/** The Start page a driver gets from a partner campaign: check two numbers, agree, press one button. */
export function DriverStart({
  token,
  view,
  reload,
  openSession,
}: {
  token: string;
  view: PublicStartView;
  reload: () => Promise<void>;
  openSession: (runId: string, sessionKey: string) => void;
}) {
  const { t, plain } = useDriverLang(view.campaign);
  const eligibility = isEligibilityCampaign(view.campaign);
  const KEYS = eligibility ? AYUSHMAN_KEYS : ABHA_KEYS;
  const [form, setForm] = useState<PublicReviewForm | null>(null);
  const [editing, setEditing] = useState(false);
  // The eligibility check shows the mobile number we hold as it is; the box appears only if they want another one.
  const [changeMobile, setChangeMobile] = useState(false);
  const [values, setValues] = useState<Record<Key, string>>({ aadhaarNumber: "" });
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [problem, setProblem] = useState<"needConsent" | "startError" | "tooMany" | null>(null);
  const [bad, setBad] = useState<Partial<Record<Key, boolean>>>({});
  const starting = useRef(false);

  const ready = view.status === "ready";
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    publicStart
      .form(token)
      .then((f) => {
        if (cancelled) return;
        setForm(f);
        // Something was refused or is missing: show the boxes straight away.
        if (f.fixes || f.fields.some((x) => !x.prefilled)) setEditing(true);
      })
      .catch(() => !cancelled && setProblem("startError"));
    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  const start = useCallback(async () => {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    setProblem(null);
    setBad({});
    const inputs = Object.fromEntries(KEYS.filter((k) => values[k]).map((k) => [k, values[k]]));
    try {
      let answer = await publicStart.start(token, inputs, true);
      // Another tap claimed it a moment ago: wait for the run to appear.
      for (let i = 0; i < 10 && !(answer.runId && answer.sessionKey); i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const v = await publicStart.view(token);
        if (v.runId && v.sessionKey) answer = { runId: v.runId, sessionKey: v.sessionKey };
      }
      if (answer.runId && answer.sessionKey) openSession(answer.runId, answer.sessionKey);
      else setProblem("startError");
    } catch (e) {
      if (isWaiting(e)) {
        setWaiting(true);
        return;
      }
      setWaiting(false);
      const fields = fieldErrorsOf(e);
      if (fields) {
        setEditing(true);
        setBad(Object.fromEntries(KEYS.filter((k) => fields[k]).map((k) => [k, true])));
      } else if (e instanceof ApiError && (e.status === 409 || e.status === 410)) await reload();
      else setProblem(e instanceof ApiError && e.status === 429 ? "tooMany" : "startError");
    } finally {
      starting.current = false;
      setBusy(false);
    }
  }, [token, values, openSession, reload, KEYS]);

  // No free place yet: ask again by itself while the page is open.
  useEffect(() => {
    if (!waiting || busy) return;
    const timer = setTimeout(() => void start(), WAIT_RETRY_MS);
    return () => clearTimeout(timer);
  }, [waiting, busy, start]);

  function submit(e: FormEvent) {
    e.preventDefault();
    // Check what was typed before anything is sent: a short number is pointed out on its own box.
    const aadhaar = form?.fields.find((f) => f.key === "aadhaarNumber");
    const wrong: Partial<Record<Key, boolean>> = {};
    if ((values.aadhaarNumber || (aadhaar && !aadhaar.prefilled)) && values.aadhaarNumber.length !== 12) wrong.aadhaarNumber = true;
    for (const key of KEYS) if (key.startsWith("mobile") && values[key] && values[key].length !== 10) wrong[key] = true;
    const state = form?.fields.find((f) => f.key === "state");
    if (state && !values.state && !state.value) wrong.state = true;
    if (Object.keys(wrong).length) {
      setEditing(true);
      setBad(wrong);
      setTimeout(() => document.getElementById(`drv-${Object.keys(wrong)[0]}`)?.focus(), 0);
      return;
    }
    if (!agreed) return setProblem("needConsent");
    void start();
  }

  const shell = (children: React.ReactNode) => (
    <DriverShell t={t}>
      {children}
    </DriverShell>
  );

  const open = view.runId && view.sessionKey ? () => openSession(view.runId as string, view.sessionKey as string) : null;
  if (view.status === "running" || view.status === "completed") {
    const done = view.status === "completed";
    return shell(
      <DriverMessage icon={done ? "✅" : "⏳"} title={done ? t.doneTitle : t.inProgressTitle}>
        {open && (
          <button type="button" data-testid="open-session" className="btn" onClick={open}>
            {done ? t.openCard : t.open}
          </button>
        )}
      </DriverMessage>,
    );
  }
  if (view.status === "failed") return shell(<DriverMessage icon="📞" title={t.failedTitle} body={t.weWillCall} />);
  if (view.status === "expired") return shell(<DriverMessage icon="⌛" title={t.expiredTitle} body={t.expiredBody} />);

  if (waiting) {
    return shell(
      <div data-testid="waiting">
        <DriverMessage icon="⏳" title={t.waitTitle} body={t.waitBody}>
          <div className="drv-spin" aria-hidden />
        </DriverMessage>
      </div>,
    );
  }

  const name = view.customerName ? ` ${view.customerName}` : "";
  return shell(
    <form onSubmit={submit} data-testid="driver-start" noValidate>
      <h1 className="drv-title">
        {t.hello}
        {name} 🙏
      </h1>
      <p className="drv-lead">
        <b>{t.cardTitle}</b>
        <br />
        {t.cardSub}
      </p>

      {view.lastFailure && (
        <div data-testid="last-failure" className="note hold">
          <b>{t.lastTry}</b>
          <div>{plainReason(t, view.lastFailure)}</div>
        </div>
      )}

      <div className="note care">
        <div>📱 {t.keepPhone}</div>
      </div>

      {!form ? (
        <p className="center">{t.loading}</p>
      ) : (
        <div className="card">
          <div className="drv-head">
            <h2>{t.yourDetails}</h2>
            {!editing && (
              <button type="button" data-testid="change-details" className="drv-link" onClick={() => setEditing(true)}>
                {t.change}
              </button>
            )}
          </div>
          {KEYS.map((key) => {
            const field = form.fields.find((f) => f.key === key);
            if (!field) return null;
            // The ABHA mobile came with the lead: only asked when it is missing or the portal refused it. The eligibility
            // check shows it, because the OTP goes to that number.
            if (key === "mobile" && field.prefilled && !form.fixes?.mobile) return null;
            if (key === "state") {
              return (
                <div className="drv-field" key={key}>
                  <label htmlFor="drv-state">{t.state}</label>
                  <select
                    id="drv-state"
                    data-testid="input-state"
                    className={`drv-input${bad.state || form.fixes?.state ? " bad" : ""}`}
                    value={values.state ?? field.value ?? ""}
                    onChange={(e) => {
                      setValues((v) => ({ ...v, state: e.target.value }));
                      setBad((b) => ({ ...b, state: false }));
                    }}
                  >
                    <option value="">{plain.pickState}</option>
                    {(field.options ?? []).map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                  {bad.state && (
                    <p role="alert" className="err">
                      {t.badState}
                    </p>
                  )}
                </div>
              );
            }
            const isAadhaar = key === "aadhaarNumber";
            const mustType = !field.prefilled;
            return (
              <div className="drv-field" key={key}>
                <label htmlFor={`drv-${key}`}>{isAadhaar ? t.aadhaar : t.mobile}</label>
                {isAadhaar && !field.prefilled && (
                  <p className="drv-ask-note" data-testid="aadhaar-missing">
                    {t.aadhaarMissing}
                  </p>
                )}
                {editing && isAadhaar ? (
                  <>
                    <AadhaarBox
                      value={values.aadhaarNumber}
                      onChange={(digits) => setValues((v) => ({ ...v, aadhaarNumber: digits }))}
                      bad={!!(bad.aadhaarNumber || form.fixes?.aadhaarNumber)}
                      placeholder={field.hint ?? ""}
                      label={plain.showNumber}
                      show={plain.showNumber}
                      hide={plain.hideNumber}
                    />
                    <small>
                      {t.aadhaarHelp}
                      {!mustType && <> · {t.keepOld}</>}
                    </small>
                    <small>{t.checkAadhaar}</small>
                  </>
                ) : editing && !(eligibility && !isAadhaar && field.prefilled && !changeMobile && !bad[key] && !form.fixes?.[key]) ? (
                  <>
                    <input
                      id={`drv-${key}`}
                      data-testid={`input-${key}`}
                      className={`drv-input${bad[key] || form.fixes?.[key] ? " bad" : ""}`}
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={isAadhaar ? 12 : 10}
                      placeholder={field.hint ?? ""}
                      value={values[key] ?? ""}
                      onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value.replace(/\D/g, "") }))}
                    />
                    <small>
                      {t.mobileHelp}
                      {!mustType && <> · {t.keepOld}</>}
                    </small>
                  </>
                ) : (
                  <div className="drv-value" data-testid={`value-${key}`}>
                    {field.hint}
                    {editing && (
                      <button type="button" data-testid="change-mobile" className="drv-link" onClick={() => setChangeMobile(true)}>
                        {t.change}
                      </button>
                    )}
                  </div>
                )}
                {bad[key] && (
                  <p role="alert" className="err">
                    {isAadhaar ? t.badAadhaar : t.badMobile}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <label className="drv-consent">
        <input
          type="checkbox"
          data-testid="consent"
          checked={agreed}
          onChange={(e) => {
            setAgreed(e.target.checked);
            setProblem(null);
          }}
        />
        <span>{t.consent}</span>
      </label>

      {problem && (
        <p role="alert" data-testid="start-error" className="err">
          {t[problem]}
        </p>
      )}
      <button type="submit" data-testid="start-button" className="btn" disabled={busy || !form}>
        {busy ? t.starting : t.start}
      </button>
    </form>,
  );
}
