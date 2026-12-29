"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/PageHeader";
import { FileDropzone } from "@/components/FileDropzone";
import { API_BASE, ApiError, api, downloadFile, getToken } from "@/lib/api";

// Partner campaigns: leads from a sheet who each get a WhatsApp link and make their own card. Not "Run from a sheet",
// which runs every row straight away.
const CAMPAIGNS = [
  { key: "eicher", tab: "ABHA card", env: "EICHER" },
  // Made automatically from the ABHA successes, so it has a report but no upload.
  { key: "eicherayushman", tab: "Ayushman eligibility", env: "EICHER_AYUSHMAN" },
  // A contact list (name and mobile), sent one lot at a time.
  { key: "eicherdirect", tab: "Ayushman campaign", env: "EICHER_DIRECT" },
];
const NO_LOT = "(none)";
const ALL_LOTS = "All lots";
const CALL_RESULTS = ["No answer", "Will do it", "Needs help", "Wrong number", "Not interested", "Done"];

interface Status {
  intakeSecretSet: boolean;
  whatsappConfigured: boolean;
  templateSet: boolean;
  linkBaseSet: boolean;
  wavesOn: boolean;
  inSendingHours: boolean;
  hours: string;
  waveSize: number;
  waveMinutes: number;
  maxRuns: number;
  workerConcurrency: number;
  activeRuns: number;
  followUp?: { on: boolean };
  manualLots?: boolean;
}

interface Lead {
  id: string;
  lot: string;
  runId: string;
  name: string;
  mobile: string;
  area: string;
  eligibility: string;
  status: string;
  call: string;
  callResult: string;
  callNote: string;
  failureReason: string;
  tries: number;
}

interface Summary {
  lots: Array<{ name: string; count: number; held?: number }>;
  total: number;
  toCall: number;
  counts: Record<string, number>;
}

const PAGE_SIZE = 50;

interface Upload {
  dryRun: boolean;
  added: number;
  rows: Array<{ row: number; status: "added" | "ready" | "duplicate" | "invalid" | "not_driver"; reason?: string }>;
}

const UPLOAD_LABEL = { added: "added", ready: "ready to import", duplicate: "already imported", invalid: "need fixing", not_driver: "not a driver" };

export default function CampaignsPage() {
  const [campaign, setCampaign] = useState(CAMPAIGNS[0].key);
  // Keyed: switching starts afresh, so one campaign's late answer can never fill the other's table.
  return <CampaignView key={campaign} campaign={campaign} onSwitch={setCampaign} />;
}

function CampaignView({ campaign, onSwitch }: { campaign: string; onSwitch: (key: string) => void }) {
  const CAMPAIGN = campaign;
  const env = CAMPAIGNS.find((c) => c.key === campaign)!.env;
  const followUp = campaign === "eicherayushman";
  const contactList = campaign === "eicherdirect";
  const eligibility = followUp || contactList;
  const { user, loading } = useRequireAuth();
  const { isSuperAdmin, readOnly } = useAuth();
  const [status, setStatus] = useState<Status | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [page, setPage] = useState(1);
  const [listTotal, setListTotal] = useState(0);
  const [filter, setFilter] = useState("All");
  const [lot, setLot] = useState(ALL_LOTS);
  const [lotName, setLotName] = useState("");
  // Export filters: days are YYYY-MM-DD (India time), outcome is "", "success" or "failed".
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const [exportOutcome, setExportOutcome] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const allowed = !!user && !readOnly;

  // The server counts and pages: only the numbers and the 50 rows on screen are fetched, however many drivers there are.
  const load = useCallback(async () => {
    try {
      const q = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
      const summaryQ = new URLSearchParams();
      if (lot !== ALL_LOTS) {
        q.set("lot", lot);
        summaryQ.set("lot", lot);
      }
      if (filter !== "All") q.set("outcome", filter);
      const [s, sum, r] = await Promise.all([
        api.get<Status>(`/campaigns/${CAMPAIGN}/status`),
        api.get<Summary>(`/campaigns/${CAMPAIGN}/summary?${summaryQ}`),
        api.get<{ rows: Lead[]; total: number }>(`/campaigns/${CAMPAIGN}/leads?${q}`),
      ]);
      setStatus(s);
      setSummary(sum);
      setLeads(r.rows);
      setListTotal(r.total);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load the campaign");
    }
  }, [CAMPAIGN, page, lot, filter]);

  useEffect(() => {
    if (!allowed) return;
    void load();
    // Slower than before (the page is only a view of the work going on), and paused while the tab is hidden.
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 30_000);
    return () => clearInterval(t);
  }, [allowed, load]);

  async function send(dryRun: boolean) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      // multipart, so the JSON-only api helper can't be used
      const form = new FormData();
      form.append("file", file);
      form.append("dryRun", String(dryRun));
      if (lotName.trim()) form.append("lot", lotName.trim());
      const token = getToken();
      const res = await fetch(`${API_BASE}/campaigns/${CAMPAIGN}/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((Array.isArray(body.message) ? body.message.join(", ") : body.message) || res.statusText);
      }
      setUpload({ dryRun, ...(await res.json()) });
      if (!dryRun) {
        setFile(null);
        setLotName("");
        void load();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not upload the sheet");
    } finally {
      setBusy(false);
    }
  }

  async function setLotSending(name: string, send: boolean, count: number) {
    const question = send
      ? `Send the WhatsApp link to ${count} people in "${name}"? Messages go out in small groups during sending hours.`
      : `Stop sending "${name}"? Links already sent keep working.`;
    if (!window.confirm(question)) return;
    setError(null);
    setNotice(null);
    try {
      const res = await api.post<{ changed: number }>(`/campaigns/${CAMPAIGN}/lots`, { lot: name, send });
      setNotice(send ? `${res.changed} links will go out from "${name}".` : `${res.changed} links held back in "${name}".`);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not change the lot");
    }
  }

  async function saveCall(lead: Lead, result: string, note: string) {
    setError(null);
    try {
      await api.patch(`/campaigns/${CAMPAIGN}/leads/${lead.id}/call`, { result, note });
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save the call result");
    }
  }

  async function resend(lead: Lead) {
    if (!window.confirm(`Send the WhatsApp link to ${lead.name} again?`)) return;
    setError(null);
    setNotice(null);
    try {
      const res = await api.post<{ sent: boolean; startUrl: string }>(`/campaigns/${CAMPAIGN}/leads/${lead.id}/resend`);
      if (res.sent) setNotice(`Link sent to ${lead.name}.`);
      else setError(`WhatsApp did not accept the message for ${lead.name}. Check the settings above.`);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not send the link");
    }
  }

  if (loading || !user) return null;

  if (readOnly) {
    return (
      <div>
        <PageHeader eyebrow="Campaigns" title="Eicher drivers" />
        <p className="p-8 text-sm text-text-muted">This page shows drivers&apos; phone numbers, so it is for Super Admins and Operators only.</p>
      </div>
    );
  }

  const lotList = summary?.lots ?? [];
  const counts = new Map(Object.entries(summary?.counts ?? {}));
  const toCall = summary?.toCall ?? 0;
  const filters = ["All", "To call", ...counts.keys()];
  const shown = leads;
  const pages = Math.max(Math.ceil(listTotal / PAGE_SIZE), 1);
  const countOf = (name: string) => (name === ALL_LOTS ? lotList.reduce((n, l) => n + l.count, 0) : (lotList.find((l) => l.name === name)?.count ?? 0));

  const warnings: string[] = [];
  if (status) {
    if (!followUp && !status.intakeSecretSet) warnings.push("CAMPAIGN_INTAKE_SECRET is not set: the sheet cannot be imported.");
    if (!status.whatsappConfigured) warnings.push("WhatsApp (Gallabox) is not set up: no link can be sent.");
    if (!status.templateSet) warnings.push(`${env}_LINK_TEMPLATE is not set: no link can be sent.`);
    if (!status.linkBaseSet) warnings.push("START_LINK_BASE is not set: the links will not open.");
    if (status.followUp && !status.followUp.on) warnings.push(`Off (${env}_FOLLOWUP): drivers who finish their ABHA card now are not added here.`);
    if (!followUp && !status.wavesOn) warnings.push(`Sending is off (${env}_WAVES). Imported people wait until it is turned on.`);
    else if (!status.inSendingHours) warnings.push(`Outside sending hours (${status.hours}, India time). Sending resumes then.`);
    if (status.workerConcurrency < status.maxRuns)
      warnings.push(
        `The server runs ${status.workerConcurrency} automation(s) at once (WORKFLOW_CONCURRENCY) but this campaign allows ${status.maxRuns}: drivers would wait in the queue.`,
      );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Campaigns"
        title="Eicher drivers"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-text-muted flex items-center gap-1">
              From
              <input type="date" className="input !py-1 text-sm" data-testid="export-from" max={exportTo || undefined} value={exportFrom} onChange={(e) => setExportFrom(e.target.value)} />
            </label>
            <label className="text-xs text-text-muted flex items-center gap-1">
              To
              <input type="date" className="input !py-1 text-sm" data-testid="export-to" min={exportFrom || undefined} value={exportTo} onChange={(e) => setExportTo(e.target.value)} />
            </label>
            <select className="input !py-1 text-sm" aria-label="Outcome" data-testid="export-outcome" value={exportOutcome} onChange={(e) => setExportOutcome(e.target.value)}>
              <option value="">All outcomes</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
              {eligibility && <option value="eligible">Eligible</option>}
              {eligibility && <option value="not_eligible">Not eligible</option>}
            </select>
            <button
              className="btn-ghost"
              data-testid="download-report"
              onClick={() => {
                const q = new URLSearchParams({ format: "csv" });
                if (lot !== ALL_LOTS) q.set("lot", lot);
                if (exportFrom) q.set("from", exportFrom);
                if (exportTo) q.set("to", exportTo);
                if (exportOutcome) q.set("outcome", exportOutcome);
                const parts = [CAMPAIGN, lot === ALL_LOTS ? "" : lot.replace(/[^a-z0-9]+/gi, "-"), exportFrom, exportTo && `to-${exportTo}`, exportOutcome].filter(Boolean);
                downloadFile(`/campaigns/${CAMPAIGN}/report?${q}`, `${parts.join("-")}-report.csv`).catch((e) => setError(e.message));
              }}
            >
              {lot === ALL_LOTS ? "Download report (.csv)" : "Download this lot's report (.csv)"}
            </button>
          </div>
        }
      />
      <div className="p-8 max-w-6xl">
        <div className="flex gap-2 mb-4" data-testid="campaign-tabs">
          {CAMPAIGNS.map((c) => (
            <button key={c.key} className={`btn-ghost ${campaign === c.key ? "!text-signal !border-signal/50" : ""}`} onClick={() => onSwitch(c.key)}>
              {c.tab}
            </button>
          ))}
        </div>
        {status && (
          <section className="mb-5 text-sm text-text-muted" data-testid="campaign-status">
            <p>
              {followUp
                ? `A driver is added when their ABHA card succeeds, and gets the link within seconds, at any time of day. Reminders go ${status.hours} India time`
                : `${contactList ? "Once you press Send for a lot, links" : "Links"} go out ${status.waveSize} at a time, every ${status.waveMinutes} minutes, ${status.hours} India time`}
              . Running now{followUp ? " (ABHA and Ayushman together)" : ""}:{" "}
              <span className="text-text-primary">{status.activeRuns}</span> of {status.maxRuns}.
            </p>
            {warnings.map((w) => (
              <p key={w} className="text-warn mt-1">
                ⚠ {w}
              </p>
            ))}
          </section>
        )}

        {isSuperAdmin && !followUp && (
          <section className="mb-8">
            <FileDropzone
              file={file}
              onFile={(f) => {
                setFile(f);
                setUpload(null);
              }}
              accept=".xlsx,.csv"
              maxBytes={2 * 1024 * 1024}
              hint={
                contactList
                  ? "Columns: Name, Mobile (Area = state, if you have it) · a long sheet is split into lots of 600 · nothing is sent until you press Send for a lot"
                  : "Columns: Name, Area, Aadhaar (may be empty), Mobile, Driver · only rows with Driver = TRUE are imported · up to 600 rows per lot"
              }
              testId="campaign-file"
            />
            <div className="flex flex-wrap justify-end items-center gap-2 mt-3">
              <input
                className="input !py-1 text-sm w-64"
                placeholder="Lot name (e.g. Pune batch 1)"
                aria-label="Lot name"
                data-testid="lot-name"
                maxLength={60}
                value={lotName}
                onChange={(e) => setLotName(e.target.value)}
              />
              <button className="btn-ghost" disabled={!file || busy} onClick={() => send(true)} data-testid="campaign-check">
                Check sheet
              </button>
              <button
                className="bg-signal text-ink font-semibold rounded-md px-5 py-2 text-sm disabled:opacity-40"
                // Checked first, so mistakes in the sheet are seen before anyone is imported.
                disabled={!file || busy || !upload?.dryRun || !upload.rows.some((r) => r.status === "ready")}
                onClick={() => send(false)}
                data-testid="campaign-import"
              >
                {busy ? "Working…" : contactList ? "Import contacts" : "Import drivers"}
              </button>
            </div>
            {upload && (
              <div className="mt-3 text-sm" data-testid="campaign-upload">
                <p>
                  {upload.dryRun ? "Checked, nothing saved yet: " : "Imported: "}
                  {(Object.keys(UPLOAD_LABEL) as Array<keyof typeof UPLOAD_LABEL>)
                    .map((k) => [k, upload.rows.filter((r) => r.status === k).length] as const)
                    .filter(([, n]) => n)
                    .map(([k, n]) => `${n} ${UPLOAD_LABEL[k]}`)
                    .join(", ")}
                </p>
                <ul className="mt-1 max-h-40 overflow-auto font-mono text-xs text-danger">
                  {upload.rows
                    .filter((r) => r.status === "invalid")
                    .map((r) => (
                      <li key={r.row}>
                        Row {r.row}: {r.reason}
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {error && (
          <p role="alert" className="text-danger text-sm mb-3">
            {error}
          </p>
        )}
        {notice && <p className="text-ok text-sm mb-3">{notice}</p>}

        {lotList.length > 0 && (
          <div className="mb-4" data-testid="campaign-lots">
            <div className="flex flex-wrap gap-2 mb-2">
              {[ALL_LOTS, ...lotList.map((l) => l.name)].map((name) => (
                <button
                  key={name}
                  onClick={() => {
                    setLot(name);
                    setFilter("All");
                    setPage(1);
                  }}
                  className={`btn-ghost ${lot === name ? "!text-signal !border-signal/50" : ""}`}
                >
                  {name} ({countOf(name)})
                </button>
              ))}
            </div>
            {status?.manualLots && isSuperAdmin && (
              <ul className="mb-2 space-y-1" data-testid="lot-sending">
                {lotList
                  .filter((l) => lot === ALL_LOTS || l.name === lot)
                  .map((l) => (
                    <li key={l.name} className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
                      <span className="text-text-primary">{l.name}</span>
                      <span>{l.held ? `${l.held} of ${l.count} waiting for you` : "released"}</span>
                      {l.held ? (
                        <button className="btn-ghost !text-signal !border-signal/50" onClick={() => setLotSending(l.name, true, l.held!)}>
                          Send
                        </button>
                      ) : (
                        <button className="btn-ghost" onClick={() => setLotSending(l.name, false, l.count)}>
                          Stop sending
                        </button>
                      )}
                    </li>
                  ))}
              </ul>
            )}
            <p className="text-xs text-text-muted" data-testid="lot-summary">
              {lot === ALL_LOTS ? "All lots" : lot}: {summary?.total ?? 0} drivers · {counts.get("Success") ?? 0} done ·{" "}
              {[...counts].filter(([k]) => k.startsWith("Failed")).reduce((n, [, v]) => n + v, 0)} failed · {counts.get("Link not sent yet") ?? 0} waiting for their link ·{" "}
              {toCall} to call
            </p>
          </div>
        )}
        <div className="flex flex-wrap gap-2 mb-3">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
              className={`btn-ghost ${filter === f ? "!text-signal !border-signal/50" : ""}`}
            >
              {f} ({f === "All" ? (summary?.total ?? 0) : f === "To call" ? toCall : counts.get(f)})
            </button>
          ))}
        </div>
        <div className="border border-ink-line rounded-md overflow-auto">
          <table className="w-full text-xs font-mono" data-testid="campaign-leads">
            <thead className="bg-ink-panel text-text-muted text-left">
              <tr>
                {["Driver", ...(lot === ALL_LOTS ? ["Lot"] : []), "Mobile", "Status", ...(eligibility ? ["Eligibility"] : []), "Call", "Call result", "Note", ""].map((h, i) => (
                  <th key={i} className="px-3 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id} className="border-t border-ink-line align-top">
                  <td className="px-3 py-2">
                    {l.name}
                    <div className="text-text-dim">{l.area}</div>
                  </td>
                  {lot === ALL_LOTS && <td className="px-3 py-2 text-text-dim">{l.lot || NO_LOT}</td>}
                  <td className="px-3 py-2">
                    <a href={`tel:+91${l.mobile}`} className="hover:text-signal">
                      {l.mobile}
                    </a>
                  </td>
                  <td className="px-3 py-2">
                    <span className={l.status === "Success" ? "text-ok" : l.status.startsWith("Failed") ? "text-danger" : ""}>{l.status}</span>
                    {l.tries > 0 && <span className="text-text-dim"> · {l.tries} tries</span>}
                    {l.failureReason && <div className="text-text-dim max-w-xs">{l.failureReason}</div>}
                  </td>
                  {eligibility && <td className={`px-3 py-2 ${l.eligibility === "Eligible" ? "text-ok" : ""}`}>{l.eligibility || "—"}</td>}
                  <td className="px-3 py-2 text-warn">{l.call}</td>
                  <td className="px-3 py-2">
                    <select aria-label={`Call result for ${l.name}`} className="input !py-1 !text-xs" value={l.callResult} onChange={(e) => saveCall(l, e.target.value, l.callNote)}>
                      <option value="">—</option>
                      {CALL_RESULTS.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      // Remounted when the saved note changes, so the 15-second refresh never wipes what is being typed.
                      key={l.callNote}
                      aria-label={`Note for ${l.name}`}
                      className="input !py-1 !text-xs w-40 disabled:opacity-40"
                      defaultValue={l.callNote}
                      maxLength={300}
                      disabled={!l.callResult}
                      onBlur={(e) => e.target.value !== l.callNote && saveCall(l, l.callResult, e.target.value)}
                    />
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {l.runId && (
                      <Link href={`/runs/${l.runId}`} className="hover:text-signal mr-3">
                        Run
                      </Link>
                    )}
                    {l.status !== "Success" && l.status !== "In progress" && (
                      <button onClick={() => resend(l)} className="text-text-muted hover:text-signal">
                        Resend link
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr>
                  <td colSpan={eligibility ? 9 : 8} className="px-3 py-6 text-center text-text-muted">
                    {summary?.total ? "Nobody in this list." : followUp ? "No drivers yet." : "No drivers imported yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-end gap-3 mt-3 text-xs text-text-muted" data-testid="campaign-pager">
            <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
              Previous
            </button>
            <span>
              Page {page} of {pages} · {listTotal} drivers, newest first
            </span>
            <button className="btn-ghost" disabled={page >= pages} onClick={() => setPage((p) => Math.min(p + 1, pages))}>
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
