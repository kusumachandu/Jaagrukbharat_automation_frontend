"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { publicSession } from "@/lib/public-api";
import { PublicAwaiting, PublicSessionView, RunStatus } from "@/lib/types";
import { OtpBoxes } from "@/components/session/OtpBoxes";
import { isEligibilityCampaign, plainReason } from "@/lib/driverText";
import { DriverBoth, DriverMessage, DriverShell, useDriverLang } from "./DriverShell";

// The session window for a partner campaign's driver. One thing at a time, chosen by what the run is waiting for,
// in the driver's language: none of the server's progress text is shown.
export function DriverSession({ runId, sessionKey, view }: { runId: string; sessionKey: string; view: PublicSessionView }) {
  const { t, plain } = useDriverLang(view.campaign);
  const eligibility = isEligibilityCampaign(view.campaign);
  const { awaiting, summary, status } = view;
  const finished = status === RunStatus.SUCCESS || status === RunStatus.FAILED || status === RunStatus.CANCELLED;
  const pct = summary.stepsTotal > 0 ? Math.round((summary.stepsDone / summary.stepsTotal) * 100) : 5;

  let body: React.ReactNode;
  if (!finished && awaiting?.canAnswer) {
    body = <Ask key={awaiting.prompt} t={t} plain={plain} eligibility={eligibility} runId={runId} sessionKey={sessionKey} awaiting={awaiting} />;
  } else if (!finished && awaiting) {
    body = (
      <div data-testid="on-hold">
        <DriverMessage icon="🛠️" title={t.holdTitle} body={t.holdBody} />
      </div>
    );
  } else if (!finished) {
    body = (
      <div data-testid="working">
        <DriverMessage icon="⏳" title={t.working} body={t.workingBody}>
          <div className="bar" aria-label={`${pct}%`}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <div className="drv-spin" aria-hidden />
        </DriverMessage>
      </div>
    );
  } else if (status === RunStatus.SUCCESS && eligibility) {
    // Both answers are results: "not eligible" is not a failed try.
    const no = summary.result?.tone === "negative";
    body = (
      <div data-testid={no ? "not-eligible" : "eligible"}>
        {summary.result ? (
          <DriverMessage icon={no ? "ℹ️" : "✅"} title={no ? t.notEligibleTitle : t.eligibleTitle} body={no ? t.notEligibleBody : t.eligibleBody} />
        ) : (
          <DriverMessage icon="✅" title={t.doneTitle} body={t.weWillCall} />
        )}
      </div>
    );
  } else if (status === RunStatus.SUCCESS && summary.result?.tone !== "negative") {
    body = (
      <div data-testid="success">
        <DriverMessage icon="✅" title={t.doneTitle} body={summary.files.length ? t.saveNote : t.noFile}>
          {summary.files.map((f) => (
            <a key={f.id} data-testid="file-link" className="btn drv-download" href={publicSession.fileUrl(runId, sessionKey, f.id)} download={f.filename}>
              ⬇️ {t.download}
            </a>
          ))}
        </DriverMessage>
      </div>
    );
  } else {
    body = (
      <div data-testid="failed">
        <DriverMessage icon="⚠️" title={t.failedTitle} body={plainReason(t, summary.failure?.reason)}>
          {view.retry ? (
            <>
              <a data-testid="retry-link" className="btn" href={view.retry.startUrl}>
                {t.retry}
              </a>
              <p>
                {view.retry.attemptsLeft} {t.triesLeft}
              </p>
            </>
          ) : (
            <p>{t.weWillCall}</p>
          )}
        </DriverMessage>
      </div>
    );
  }

  return (
    <DriverShell t={t}>
      <div aria-live="polite">{body}</div>
    </DriverShell>
  );
}

function Ask({ t, plain, eligibility, runId, sessionKey, awaiting }: { t: DriverBoth; plain: Record<string, string>; eligibility: boolean; runId: string; sessionKey: string; awaiting: PublicAwaiting }) {
  const [value, setValue] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const kind = awaiting.kind;
  const length = awaiting.length ?? 6;
  // The engine's own wording when the website refused the last answer.
  const wasWrong = /wasn.t accepted/i.test(awaiting.prompt);

  const loadImage = useCallback(async () => {
    setImage(null);
    try {
      setImage((await publicSession.promptImage(runId, sessionKey)).dataUrl);
    } catch {
      setTimeout(() => setNonce((n) => n + 1), 3000);
    }
  }, [runId, sessionKey]);

  useEffect(() => {
    if (awaiting.hasImage) void loadImage();
  }, [awaiting.hasImage, loadImage, nonce]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await publicSession.answer(runId, sessionKey, kind === "details" ? JSON.stringify(fields) : value);
      setSent(true);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div data-testid="prompt-sent">
        <DriverMessage icon="👍" title={t.sent} />
      </div>
    );
  }

  const ready = kind === "details" ? true : kind === "otp" ? value.length === length : value.trim().length > 0;

  return (
    <form onSubmit={submit} className="card ask drv-ask" data-testid="prompt-card" data-kind={kind}>
      <h3>{t.yourTurn}</h3>

      {kind === "otp" && (
        <>
          <div className="drv-icon" aria-hidden>
            💬
          </div>
          <h2>{t.otpTitle}</h2>
          <p className="hint">{eligibility || (/mobile/i.test(awaiting.prompt) && !/aadhaar/i.test(awaiting.prompt)) ? t.otpMobile : t.otpAadhaar}</p>
          <p className="hint">{t.otpWhere}</p>
          {wasWrong && (
            <p role="alert" className="note bad">
              {t.otpWrong}
            </p>
          )}
          <div className="boxes">
            <OtpBoxes length={length} value={value} onChange={setValue} disabled={busy} boxClassName="otpbox" />
          </div>
        </>
      )}

      {kind === "captcha" && (
        <>
          <h2>{t.captchaTitle}</h2>
          <p className="hint">{t.captchaBody}</p>
          {wasWrong && (
            <p role="alert" className="note bad">
              {t.captchaWrong}
            </p>
          )}
          <div className="captcha drv-captcha">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img data-testid="prompt-image" src={image} alt={plain.captchaTitle} />
            ) : (
              <span>{t.pictureLoading}</span>
            )}
          </div>
          <button type="button" className="reload" onClick={() => setNonce((n) => n + 1)}>
            {t.captchaReload}
          </button>
          <input
            data-testid="prompt-input"
            className="field"
            // ABHA asks a sum; the Ayushman portal shows letters and digits.
            inputMode={eligibility ? "text" : "numeric"}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            maxLength={eligibility ? 10 : 4}
            placeholder={plain.answer}
            value={value}
            onChange={(e) => setValue(e.target.value.replace(eligibility ? /\s/g : /[^\d]/g, ""))}
          />
        </>
      )}

      {kind === "details" && (
        <>
          <h2>{t.fixTitle}</h2>
          {(awaiting.fields ?? []).map((f) => (
            <div className="drv-field" key={f.key}>
              <label htmlFor={`fix-${f.key}`}>{f.key === "aadhaarNumber" ? t.aadhaar : f.key === "mobile" ? t.mobile : f.title}</label>
              <input
                id={`fix-${f.key}`}
                data-testid={`fix-${f.key}`}
                className="drv-input"
                inputMode="numeric"
                autoComplete="off"
                placeholder={f.current ?? ""}
                value={fields[f.key] ?? ""}
                onChange={(e) => setFields((v) => ({ ...v, [f.key]: e.target.value.replace(/\D/g, "") }))}
              />
              <small>{t.keepOld}</small>
            </div>
          ))}
        </>
      )}

      {kind !== "otp" && kind !== "captcha" && kind !== "details" && (
        // A question this screen has no wording of its own for: shown as the workflow asks it.
        <>
          <h2>{awaiting.prompt}</h2>
          {awaiting.hasImage && image && (
            <div className="captcha drv-captcha">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" />
            </div>
          )}
          <input data-testid="prompt-input" className="field" autoComplete="off" maxLength={64} value={value} onChange={(e) => setValue(e.target.value)} />
        </>
      )}

      {error && (
        <p role="alert" className="err">
          {t.sendError}
        </p>
      )}
      <button type="submit" data-testid="prompt-submit" className="btn" disabled={!ready || busy}>
        {busy ? t.sending : t.submit}
      </button>
    </form>
  );
}
