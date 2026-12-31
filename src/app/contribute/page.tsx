"use client";

import { ArrowLeft, CheckCircle2, FileCheck2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { lintNeutralityTone } from "@/lib/narrative/synthesizer";

export default function ContributeProofPage() {
  const [charterAccepted, setCharterAccepted] = useState(false);
  const [title, setTitle] = useState("");
  const [summaryFactual, setSummaryFactual] = useState("");
  const [startYear, setStartYear] = useState("1857");
  const [locationName, setLocationName] = useState("");
  const [latitude, setLatitude] = useState("28.65");
  const [longitude, setLongitude] = useState("77.24");
  const [sensitivityTier, setSensitivityTier] = useState<
    "standard" | "sensitive" | "highly_contested"
  >("standard");
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceAuthor, setSourceAuthor] = useState("");
  const [pageOrFolio, setPageOrFolio] = useState("");
  const [locator, setLocator] = useState("");
  const [perspectiveHeldBy, setPerspectiveHeldBy] = useState("");
  const [perspectiveAccount, setPerspectiveAccount] = useState("");
  const [perspectiveSourceTitle, setPerspectiveSourceTitle] = useState("");
  const [resultMsg, setResultMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const liveTone = lintNeutralityTone(`${title} ${summaryFactual} ${perspectiveAccount}`);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResultMsg(null);

    const payload: Record<string, unknown> = {
      charterAccepted,
      targetType: "event",
      sensitivityTier,
      title,
      summaryFactual,
      startYear: Number(startYear),
      datePrecision: "year",
      datingMethod: "archival_record",
      latitude: Number(latitude),
      longitude: Number(longitude),
      locationName,
      primaryCountryCode: "IN",
      macroRegion: "north",
      sources: sourceTitle
        ? [
            {
              authorOrCreator: sourceAuthor,
              title: sourceTitle,
              kind: "primary_archival",
              externalResolver: locator.startsWith("http") ? "url" : "physical_archive",
              pageOrFolio,
              ...(locator.startsWith("http")
                ? { url: locator }
                : { archiveCallNumber: locator }),
            },
          ]
        : [],
    };

    if (perspectiveHeldBy.trim() || perspectiveAccount.trim()) {
      payload.perspectives = [
        {
          heldByLabel: perspectiveHeldBy,
          perspectiveCategory: "community_tradition",
          stanceSummary: `View held by ${perspectiveHeldBy}`,
          accountText: perspectiveAccount,
          evidenceGrade: "community_tradition_or_belief",
          sources: perspectiveSourceTitle
            ? [
                {
                  authorOrCreator: perspectiveHeldBy,
                  title: perspectiveSourceTitle,
                  kind: "community_text",
                  externalResolver: "physical_archive",
                  pageOrFolio: "Section 1",
                  archiveCallNumber: "COMMUNITY-REF",
                },
              ]
            : [],
        },
      ];
    }

    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      const firstIssue = data.issues?.[0]?.message;
      setResultMsg({
        ok: false,
        text: firstIssue ? `${data.error} (${firstIssue})` : data.error,
      });
    } else {
      setResultMsg({
        ok: true,
        text: `${data.message} Quorum required: ${data.quorumRequired} reviewer(s).`,
      });
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-ink">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-oxblood hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Kalantra Atlas
      </Link>

      <div className="atlas-card mt-4 rounded-lg p-6">
        <div className="flex items-center gap-2 border-b border-atlas-border pb-3">
          <FileCheck2 className="h-6 w-6 text-oxblood" />
          <div>
            <h1 className="font-display text-2xl font-bold">
              Verified Contributor Upload & Proof Portal
            </h1>
            <p className="text-sm text-ink-muted">
              Every historical event, causal link, and community perspective requires verifiable proof before human review.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-oxblood">
              1. Documented Event Facts (Neutral Baseline)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Event or site title"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                placeholder="Year (negative for BCE e.g. -261)"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <input
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Location (e.g. Hampi, Karnataka)"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <select
                value={sensitivityTier}
                onChange={(e) =>
                  setSensitivityTier(
                    e.target.value as "standard" | "sensitive" | "highly_contested"
                  )
                }
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              >
                <option value="standard">Standard (1 Reviewer)</option>
                <option value="sensitive">Sensitive (2 Independent Reviewers)</option>
                <option value="highly_contested">
                  Highly Contested / Multi-Community (2 Reviewers)
                </option>
              </select>
              <input
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="Latitude"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <input
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="Longitude"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
            </div>

            <textarea
              required
              rows={3}
              value={summaryFactual}
              onChange={(e) => setSummaryFactual(e.target.value)}
              placeholder="Write only verifiable physical, epigraphic, or archival facts (minimum 40 characters)..."
              className="w-full rounded border border-atlas-border bg-parchment/30 p-3 text-sm"
            />
          </section>

          <section className="space-y-3 border-t border-atlas-border pt-4">
            <h2 className="font-display text-lg font-bold text-oxblood">
              2. Mandatory Proof & Source of Proof
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={sourceAuthor}
                onChange={(e) => setSourceAuthor(e.target.value)}
                placeholder="Author / Archive / ASI"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <input
                value={sourceTitle}
                onChange={(e) => setSourceTitle(e.target.value)}
                placeholder="Book, Paper, Inscription, or File Title"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <input
                value={pageOrFolio}
                onChange={(e) => setPageOrFolio(e.target.value)}
                placeholder="Page, Folio, Edict #, or Verse"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <input
                value={locator}
                onChange={(e) => setLocator(e.target.value)}
                placeholder="URL, DOI, ISBN, or Archive Call Number"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
            </div>
          </section>

          <section className="space-y-3 border-t border-atlas-border pt-4">
            <h2 className="font-display text-lg font-bold text-ink">
              3. Optional Community / Historiographical Perspective
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={perspectiveHeldBy}
                onChange={(e) => setPerspectiveHeldBy(e.target.value)}
                placeholder="Held by (Community / School name)"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
              <input
                value={perspectiveSourceTitle}
                onChange={(e) => setPerspectiveSourceTitle(e.target.value)}
                placeholder="Perspective supporting text / oral archive"
                className="rounded border border-atlas-border bg-parchment/30 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={perspectiveAccount}
              onChange={(e) => setPerspectiveAccount(e.target.value)}
              placeholder="Summarize this community's viewpoint calmly so its own holders recognize it as fair..."
              className="w-full rounded border border-atlas-border bg-parchment/30 p-3 text-sm"
            />
          </section>

          {!liveTone.passed && (
            <div className="rounded border border-oxblood bg-oxblood/10 p-3 text-xs text-oxblood">
              <strong>Neutrality Linter Warning:</strong>{" "}
              {liveTone.warnings.map((w) => `"${w.term}" — ${w.reason}`).join(" ")}
            </div>
          )}

          <label className="flex items-start gap-2 rounded border border-atlas-border bg-parchment/40 p-3 text-xs">
            <input
              type="checkbox"
              checked={charterAccepted}
              onChange={(e) => setCharterAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-oxblood"
            />
            <span>
              I affirm the <strong>Kalantra Non-Political Neutrality & Evidence Charter</strong>: every claim is backed by genuine sources, community beliefs are framed respectfully, and no partisan propaganda is included.
            </span>
          </label>

          <button
            type="submit"
            className="w-full rounded bg-oxblood py-2.5 text-sm font-semibold text-panel hover:bg-oxblood/90"
          >
            Validate Proof Package & Submit for Review
          </button>

          {resultMsg && (
            <div
              className={`flex items-start gap-2 rounded border p-3 text-sm ${
                resultMsg.ok
                  ? "border-ocean bg-ocean/10 text-ocean"
                  : "border-oxblood bg-oxblood/10 text-oxblood"
              }`}
            >
              {resultMsg.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{resultMsg.text}</span>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
