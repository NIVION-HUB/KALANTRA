"use client";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  Flag,
  GitBranch,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import {
  formatHistoricalDate,
  getEffectiveEventSpan,
} from "@/lib/chronology/fade";
import type { EventCausalImpact } from "@/lib/graph/causalGraph";
import { useAtlasStore } from "@/store/useAtlasStore";
import type {
  CausalLinkRecord,
  EventRecord,
  SourceRecord,
} from "@/types/kalantra";

interface ExploreOrRecordPanelProps {
  visibleEvents: EventRecord[];
  allEvents: EventRecord[];
  activeLinks: CausalLinkRecord[];
  sources: SourceRecord[];
  causalImpacts: Map<number, EventCausalImpact>;
}

const GRADE_LABELS: Record<string, { label: string; style: string }> = {
  archival_consensus: {
    label: "Archival / Epigraphic Consensus",
    style: "border-ocean/40 bg-ocean/10 text-ocean",
  },
  scholarly_debated: {
    label: "Scholarly Debated",
    style: "border-atlas-gold/50 bg-atlas-gold/15 text-ink",
  },
  community_tradition_or_belief: {
    label: "Community Tradition / Faith",
    style: "border-oxblood/40 bg-oxblood/10 text-oxblood",
  },
};

const DATING_LABELS: Record<string, string> = {
  archival_record: "Archival Record",
  epigraphic: "Epigraphic Inscription",
  numismatic: "Numismatic",
  radiocarbon_c14: "Radiocarbon (C14)",
  luminescence_osl: "Luminescence (OSL)",
  cosmogenic_esr: "Cosmogenic (26Al/10Be)",
  stratigraphy: "Stratigraphy",
  textual_tradition: "Textual Tradition",
  oral_tradition: "Oral Tradition",
};

export function ExploreOrRecordPanel({
  visibleEvents,
  allEvents,
  activeLinks,
  sources,
  causalImpacts,
}: ExploreOrRecordPanelProps) {
  const {
    selectedEventId,
    selectedLinkId,
    readingLens,
    removedEventIds,
    selectEvent,
    selectLink,
    setReadingLens,
    toggleRemoveCause,
  } = useAtlasStore();

  const [tab, setTab] = useState<"evidence" | "links" | "perspectives" | "audit">(
    "evidence"
  );
  const [reportCategory, setReportCategory] = useState<
    "factual_error" | "missing_perspective" | "biased_tone" | "broken_source"
  >("missing_perspective");
  const [reportDesc, setReportDesc] = useState("");
  const [reportUrl, setReportUrl] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const sourceById = new Map(sources.map((s) => [s.id, s]));
  const eventById = new Map(allEvents.map((e) => [e.id, e]));

  const selectedEvent =
    selectedEventId != null ? eventById.get(selectedEventId) ?? null : null;

  const selectedLink =
    selectedLinkId != null
      ? activeLinks.find((l) => l.id === selectedLinkId) ?? null
      : null;

  // If a causal link on the globe was clicked directly, show its Causal Evidence Drawer at top
  if (selectedLink && !selectedEvent) {
    const causeEv = eventById.get(selectedLink.causeId);
    const effectEv = eventById.get(selectedLink.effectId);
    return (
      <aside className="atlas-card flex max-h-[34rem] w-full flex-col gap-3 overflow-y-auto rounded-lg p-3.5 text-ink lg:w-80">
        <div className="flex items-center justify-between border-b border-atlas-border pb-2">
          <button
            type="button"
            onClick={() => selectLink(null)}
            className="flex items-center gap-1 text-xs font-semibold text-oxblood hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore
          </button>
          <span className="rounded bg-parchment px-2 py-0.5 text-[10px] font-semibold uppercase">
            Link Evidence
          </span>
        </div>

        <div className="rounded border border-atlas-border bg-parchment/40 p-2.5 text-xs">
          <div className="font-semibold text-oxblood">
            {causeEv?.title} → {effectEv?.title}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed">
            {selectedLink.explanationFactual}
          </p>
          <div className="mt-2 text-[11px] text-ink-muted">
            Strength: <strong className="capitalize">{selectedLink.strength}</strong>
          </div>
        </div>

        <div>
          <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-muted">
            Sources Supporting This Connection
          </h3>
          <ul className="space-y-2 text-xs">
            {selectedLink.sources.map((att) => {
              const src = sourceById.get(att.sourceId);
              if (!src) return null;
              return (
                <li
                  key={att.sourceId}
                  className="rounded border border-atlas-border bg-parchment/30 p-2"
                >
                  <div className="font-semibold">{src.title}</div>
                  <div className="text-[11px] text-ink-muted">
                    {src.authorOrCreator} · {att.pageOrFolio}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    );
  }

  // Default: Explore List
  if (!selectedEvent) {
    return (
      <aside
        aria-label="Explore visible historical events"
        className="atlas-card flex max-h-[26rem] w-full flex-col gap-2.5 rounded-lg p-3.5 text-ink lg:w-80"
      >
        <div className="flex items-center justify-between border-b border-atlas-border pb-1.5">
          <h2 className="font-display text-sm font-bold tracking-wider uppercase text-ink">
            Explore...
          </h2>
          <span className="text-[11px] text-ink-muted">
            {visibleEvents.length} visible
          </span>
        </div>

        {visibleEvents.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-muted">
            No events match this date window or filter. Move the timeline scrubber forward.
          </p>
        ) : (
          <ul className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {visibleEvents.map((ev) => {
              const span = getEffectiveEventSpan(ev, readingLens);
              const impact = causalImpacts.get(ev.id);
              return (
                <li key={ev.id}>
                  <button
                    type="button"
                    onClick={() => {
                      selectEvent(ev.id);
                      setTab("evidence");
                    }}
                    className="w-full rounded border border-transparent px-2 py-1.5 text-left transition hover:border-atlas-border hover:bg-parchment/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug text-ink">
                        {ev.title}
                      </span>
                      {ev.perspectives.length > 0 && (
                        <span
                          title="Multiple community or scholarly perspectives"
                          className="shrink-0 rounded border border-atlas-gold/50 bg-atlas-gold/15 px-1.5 py-0.5 text-[10px] font-semibold text-ink"
                        >
                          {ev.perspectives.length} Views
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted">
                      <span>
                        {formatHistoricalDate(
                          span.startYear,
                          ev.startMonth,
                          span.circaMinYear,
                          span.circaMaxYear
                        )}
                      </span>
                      <span>·</span>
                      <span>{ev.locationName}</span>
                    </div>
                    {impact && impact.status !== "normal" && (
                      <div className="mt-1 text-[10px] font-semibold text-oxblood">
                        {impact.status === "removed"
                          ? "Cause removed in simulation"
                          : impact.status === "no_recorded_support"
                            ? "No recorded support left (in active lens)"
                            : `Support weakened (${impact.remainingCauses}/${impact.totalCauses} causes)`}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
    );
  }

  // Selected Event: 4-Tab Kalantra Record Card
  const span = getEffectiveEventSpan(selectedEvent, readingLens);
  const incomingLinks = activeLinks.filter((l) => l.effectId === selectedEvent.id);
  const outgoingLinks = activeLinks.filter((l) => l.causeId === selectedEvent.id);
  const isRemoved = removedEventIds.includes(selectedEvent.id);
  const impact = causalImpacts.get(selectedEvent.id);

  const activeNarrative =
    readingLens.mode === "perspective"
      ? selectedEvent.narratives.find((n) => {
          const matchedP = selectedEvent.perspectives.find(
            (p) => p.groupSlug === readingLens.groupSlug
          );
          return matchedP ? n.perspectiveId === matchedP.id : false;
        }) ?? selectedEvent.narratives.find((n) => n.perspectiveId == null)
      : selectedEvent.narratives.find((n) => n.perspectiveId == null);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvent) return;
    setReportStatus("Sending...");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: "event",
          entityId: selectedEvent.id,
          category: reportCategory,
          description: reportDesc,
          suggestedSourceUrl: reportUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReportStatus(data.error ?? "Failed to submit report.");
      } else {
        setReportStatus(`Logged (${data.status}). SLA due: ${data.slaDueAt.slice(0, 10)}`);
        setReportDesc("");
        setReportUrl("");
      }
    } catch {
      setReportStatus("Network error while logging report.");
    }
  }

  return (
    <aside
      aria-label="Selected historical record details"
      className="atlas-card flex max-h-[36rem] w-full flex-col gap-2.5 rounded-lg p-3.5 text-ink lg:w-96"
    >
      <div className="flex items-center justify-between border-b border-atlas-border pb-2">
        <button
          type="button"
          onClick={() => selectEvent(null)}
          className="flex items-center gap-1 text-xs font-semibold text-oxblood hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore
        </button>
        <span className="rounded border border-atlas-border bg-parchment px-2 py-0.5 text-[10px] font-medium text-ink-muted">
          {DATING_LABELS[selectedEvent.datingMethod] ?? selectedEvent.datingMethod}
        </span>
      </div>

      <div>
        <h2 className="font-display text-lg font-bold leading-tight text-ink">
          {selectedEvent.title}
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
          <span className="font-semibold text-oxblood">
            {formatHistoricalDate(
              span.startYear,
              selectedEvent.startMonth,
              span.circaMinYear,
              span.circaMaxYear
            )}
          </span>
          <span>·</span>
          <span>
            {selectedEvent.historicalPlaceName
              ? `${selectedEvent.historicalPlaceName} (${selectedEvent.locationName})`
              : selectedEvent.locationName}
          </span>
        </div>
        {span.overriddenByPerspective && (
          <div className="mt-1 rounded bg-atlas-gold/15 px-2 py-0.5 text-[11px] text-ink">
            Showing chronology proposed by <strong>{span.overriddenByPerspective}</strong>
          </div>
        )}
        {impact && impact.status !== "normal" && (
          <div className="mt-1.5 rounded border border-oxblood/40 bg-oxblood/10 px-2 py-1 text-[11px] text-oxblood">
            {impact.status === "removed"
              ? "Cause temporarily removed in counterfactual simulation."
              : impact.status === "no_recorded_support"
                ? "No recorded support left in active lens (not a claim it could not have happened)."
                : `Support weakened: ${impact.remainingCauses} of ${impact.totalCauses} recorded causes remain.`}
          </div>
        )}
      </div>

      {/* 4-Tab Bar */}
      <div className="grid grid-cols-4 gap-1 border-b border-atlas-border pb-1.5 text-[11px] font-semibold">
        {(
          [
            ["evidence", "Evidence"],
            ["links", `Links (${incomingLinks.length + outgoingLinks.length})`],
            ["perspectives", `Views (${selectedEvent.perspectives.length})`],
            ["audit", "Audit"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded px-1.5 py-1 transition ${
              tab === id
                ? "bg-oxblood text-panel"
                : "text-ink-muted hover:bg-parchment/60"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 space-y-3 overflow-y-auto pr-1 text-sm">
        {tab === "evidence" && (
          <>
            <p className="leading-relaxed text-ink">{selectedEvent.summaryFactual}</p>

            {activeNarrative && (
              <div className="rounded border border-atlas-border bg-parchment/45 p-2.5">
                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-ink-muted">
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-atlas-gold" />
                    Evidence-Grounded Narrative
                  </span>
                  <span>Citation Score: {activeNarrative.verifierScore * 100}%</span>
                </div>
                <p className="text-xs leading-relaxed text-ink">
                  {activeNarrative.citationMap.map((spanItem) => (
                    <span key={spanItem.sentenceIndex} className="mr-1">
                      {spanItem.text}{" "}
                      <sup className="font-mono text-[10px] text-oxblood">
                        [{spanItem.sourceIds.map((id) => `S${id}`).join(",")}]
                      </sup>
                    </span>
                  ))}
                </p>
              </div>
            )}

            <div>
              <h3 className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-ink-muted">
                <BookOpen className="h-3.5 w-3.5" /> Verified Sources
              </h3>
              <ul className="space-y-1.5 text-xs">
                {selectedEvent.sources.map((att) => {
                  const src = sourceById.get(att.sourceId);
                  if (!src) return null;
                  return (
                    <li
                      key={`${att.sourceId}-${att.pageOrFolio}`}
                      className="rounded border border-atlas-border bg-parchment/30 p-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-ink">
                          [S{src.id}] {src.title}
                        </span>
                        {src.url && (
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 text-oxblood hover:underline"
                            aria-label={`Open external source ${src.title}`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-ink-muted">
                        {src.authorOrCreator} · {src.publicationArchive} ·{" "}
                        <span className="font-medium text-ink">{att.pageOrFolio}</span>
                      </div>
                      {(src.isbnOrDoi || src.archiveCallNumber) && (
                        <div className="mt-0.5 font-mono text-[10px] text-ink-muted">
                          {src.isbnOrDoi ?? src.archiveCallNumber}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}

        {tab === "links" && (
          <div className="space-y-3 text-xs">
            <div className="rounded border border-atlas-border bg-parchment/50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">
                  Remove-a-Cause Explorer
                </span>
                <button
                  type="button"
                  onClick={() => toggleRemoveCause(selectedEvent.id)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold ${
                    isRemoved
                      ? "bg-ink text-panel"
                      : "bg-oxblood text-panel hover:bg-oxblood/90"
                  }`}
                >
                  {isRemoved ? "Restore Event" : "Simulate Removing Cause"}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                Tests recorded historiographical links inside your active Reading Lens—never a claim that outcomes could not occur otherwise.
              </p>
            </div>

            {incomingLinks.length > 0 && (
              <div>
                <h3 className="mb-1.5 flex items-center gap-1 font-bold uppercase tracking-wide text-ink-muted">
                  <GitBranch className="h-3.5 w-3.5" /> Recorded Causes ({incomingLinks.length})
                </h3>
                <ul className="space-y-2">
                  {incomingLinks.map((link) => {
                    const causeEv = eventById.get(link.causeId);
                    return (
                      <li
                        key={link.id}
                        className="rounded border border-atlas-border bg-parchment/30 p-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => selectEvent(link.causeId)}
                            className="font-semibold text-oxblood hover:underline text-left"
                          >
                            ← {causeEv?.title ?? `Event #${link.causeId}`}
                          </button>
                          <span className="rounded bg-parchment px-1.5 py-0.5 text-[10px] capitalize">
                            {link.strength}
                          </span>
                        </div>
                        <p className="mt-1 text-ink">{link.explanationFactual}</p>
                        <div className="mt-1 text-[10px] text-ink-muted">
                          Sources:{" "}
                          {link.sources
                            .map((s) => `${sourceById.get(s.sourceId)?.citationKey ?? s.sourceId} (${s.pageOrFolio})`)
                            .join("; ")}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {outgoingLinks.length > 0 && (
              <div>
                <h3 className="mb-1.5 flex items-center gap-1 font-bold uppercase tracking-wide text-ink-muted">
                  <Compass className="h-3.5 w-3.5" /> Recorded Effects ({outgoingLinks.length})
                </h3>
                <ul className="space-y-2">
                  {outgoingLinks.map((link) => {
                    const effEv = eventById.get(link.effectId);
                    return (
                      <li
                        key={link.id}
                        className="rounded border border-atlas-border bg-parchment/30 p-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => selectEvent(link.effectId)}
                            className="font-semibold text-oxblood hover:underline text-left"
                          >
                            → {effEv?.title ?? `Event #${link.effectId}`}
                          </button>
                          <span className="rounded bg-parchment px-1.5 py-0.5 text-[10px] capitalize">
                            {link.strength}
                          </span>
                        </div>
                        <p className="mt-1 text-ink">{link.explanationFactual}</p>
                        <div className="mt-1 text-[10px] text-ink-muted">
                          Sources:{" "}
                          {link.sources
                            .map((s) => `${sourceById.get(s.sourceId)?.citationKey ?? s.sourceId} (${s.pageOrFolio})`)
                            .join("; ")}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {tab === "perspectives" && (
          <div className="space-y-2.5 text-xs">
            <div className="rounded border border-atlas-border bg-parchment/45 p-2 text-[11px] text-ink-muted">
              <strong className="text-ink">Judge for yourself:</strong> Kalantra presents every community or scholarly perspective fairly with its own sources. Pick any lens below to follow that path on the map.
            </div>

            {selectedEvent.perspectives.length === 0 ? (
              <p className="py-4 text-center text-ink-muted">
                No competing community perspectives recorded on this event yet. You can propose a sourced perspective via Contribute.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedEvent.perspectives.map((p) => {
                  const grade = GRADE_LABELS[p.evidenceGrade];
                  const isActiveLens =
                    readingLens.mode === "perspective" &&
                    readingLens.groupSlug === p.groupSlug;
                  return (
                    <div
                      key={p.id}
                      className={`rounded border p-2.5 ${
                        isActiveLens
                          ? "border-oxblood bg-oxblood/5"
                          : "border-atlas-border bg-parchment/25"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-bold text-ink">{p.heldByLabel}</span>
                        {grade && (
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${grade.style}`}
                          >
                            {grade.label}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-medium text-oxblood">
                        {p.stanceSummary}
                      </p>
                      <p className="mt-1 leading-relaxed text-ink">
                        {p.accountText}
                      </p>
                      {p.proposedStartYear && (
                        <div className="mt-1 text-[11px] text-ink-muted">
                          Proposed Dating:{" "}
                          <strong className="text-ink">
                            {formatHistoricalDate(
                              p.proposedStartYear,
                              null,
                              p.proposedCircaMinYear,
                              p.proposedCircaMaxYear
                            )}
                          </strong>
                        </div>
                      )}
                      <div className="mt-1.5 text-[11px] text-ink-muted">
                        Sources:{" "}
                        {p.sources
                          .map((s) => `${sourceById.get(s.sourceId)?.title ?? s.sourceId} (${s.pageOrFolio})`)
                          .join("; ")}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            setReadingLens(
                              isActiveLens
                                ? { mode: "all_perspectives" }
                                : {
                                    mode: "perspective",
                                    groupSlug: p.groupSlug,
                                    label: p.heldByLabel,
                                  }
                            )
                          }
                          className={`flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-semibold ${
                            isActiveLens
                              ? "border-oxblood bg-oxblood text-panel"
                              : "border-oxblood text-oxblood hover:bg-oxblood/10"
                          }`}
                        >
                          <Scale className="h-3 w-3" />
                          {isActiveLens
                            ? "Following This Perspective (Reset)"
                            : "Follow This Perspective"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === "audit" && (
          <div className="space-y-3 text-xs">
            <div className="rounded border border-atlas-border bg-parchment/40 p-2.5 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-ink">
                <ShieldCheck className="h-4 w-4 text-ocean" />
                Verification & Provenance
              </div>
              <div>Published Version: v{selectedEvent.publishedVersion}</div>
              <div>
                Reviewer Quorum: {selectedEvent.reviewerCount} independent reviewer(s)
              </div>
              <div>
                Sensitivity Tier:{" "}
                <span className="capitalize">
                  {selectedEvent.sensitivityTier.replace("_", " ")}
                </span>
              </div>
            </div>

            <form onSubmit={submitReport} className="space-y-2 rounded border border-atlas-border p-2.5">
              <div className="flex items-center gap-1.5 font-bold text-ink">
                <Flag className="h-3.5 w-3.5 text-oxblood" />
                Report Error, Bias, or Missing Perspective
              </div>
              <select
                value={reportCategory}
                onChange={(e) =>
                  setReportCategory(
                    e.target.value as
                      | "factual_error"
                      | "missing_perspective"
                      | "biased_tone"
                      | "broken_source"
                  )
                }
                className="w-full rounded border border-atlas-border bg-parchment/30 px-2 py-1 text-xs"
              >
                <option value="missing_perspective">Missing Community Perspective</option>
                <option value="biased_tone">Biased or Political Phrasing</option>
                <option value="factual_error">Factual / Date / Location Error</option>
                <option value="broken_source">Broken Source / Archive Link</option>
              </select>
              <textarea
                required
                minLength={10}
                rows={3}
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                placeholder="Describe the issue calmly with supporting evidence..."
                className="w-full rounded border border-atlas-border bg-parchment/30 p-2 text-xs focus:border-oxblood focus:outline-none"
              />
              <input
                type="url"
                value={reportUrl}
                onChange={(e) => setReportUrl(e.target.value)}
                placeholder="Optional supporting source URL"
                className="w-full rounded border border-atlas-border bg-parchment/30 px-2 py-1 text-xs focus:border-oxblood focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded bg-oxblood py-1.5 text-xs font-semibold text-panel hover:bg-oxblood/90"
              >
                Submit Report (7-Day SLA)
              </button>
              {reportStatus && (
                <p className="flex items-center gap-1 text-[11px] font-medium text-ocean">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {reportStatus}
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}
