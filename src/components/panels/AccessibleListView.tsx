"use client";

import { X } from "lucide-react";
import { formatHistoricalDate } from "@/lib/chronology/fade";
import type { EventRecord, SourceRecord } from "@/types/kalantra";

interface AccessibleListViewProps {
  events: EventRecord[];
  sources: SourceRecord[];
  onSelectEvent: (id: number) => void;
  onClose: () => void;
}

export function AccessibleListView({
  events,
  sources,
  onSelectEvent,
  onClose,
}: AccessibleListViewProps) {
  const sourceById = new Map(sources.map((s) => [s.id, s]));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Accessible chronological historical list"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
    >
      <div className="atlas-card flex max-h-[85vh] w-full max-w-4xl flex-col rounded-lg p-5">
        <div className="flex items-center justify-between border-b border-atlas-border pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Kalantra Chronological Index (Accessible View)
            </h2>
            <p className="text-xs text-ink-muted">
              Full keyboard-navigable table for screen readers and low-bandwidth connections.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close list view"
            className="rounded border border-atlas-border p-1.5 hover:bg-parchment"
          >
            <X className="h-4 w-4 text-ink" />
          </button>
        </div>

        <div className="mt-3 flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-atlas-border text-xs uppercase text-ink-muted">
                <th className="py-2 pr-3">Chronology</th>
                <th className="py-2 pr-3">Event / Site</th>
                <th className="py-2 pr-3">Region</th>
                <th className="py-2 pr-3">Primary Sources</th>
                <th className="py-2">Perspectives</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-atlas-border/60">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-parchment/40">
                  <td className="py-2.5 pr-3 font-medium text-oxblood whitespace-nowrap">
                    {formatHistoricalDate(
                      ev.startYear,
                      ev.startMonth,
                      ev.circaMinYear,
                      ev.circaMaxYear
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEvent(ev.id);
                        onClose();
                      }}
                      className="font-semibold text-ink hover:text-oxblood hover:underline text-left"
                    >
                      {ev.title}
                    </button>
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-ink-muted">
                    {ev.locationName}
                  </td>
                  <td className="py-2.5 pr-3 text-xs text-ink-muted">
                    {ev.sources
                      .map((s) => sourceById.get(s.sourceId)?.citationKey ?? s.sourceId)
                      .join(", ")}
                  </td>
                  <td className="py-2.5 text-xs">
                    {ev.perspectives.length > 0
                      ? `${ev.perspectives.length} Community/School Views`
                      : "Consensus Baseline"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
