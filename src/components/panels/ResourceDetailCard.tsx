"use client";

import {
  CalendarCheck,
  ExternalLink,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react";
import { SstIcon } from "@/components/panels/SstIcon";
import { SST_CATEGORY_MAP } from "@/lib/scrapers/sstCategories";
import type { ScrapedResourceRecord } from "@/types/resources";

interface ResourceDetailCardProps {
  resource: ScrapedResourceRecord;
  onClose: () => void;
  variant?: "atlas" | "google";
}

export function ResourceDetailCard({
  resource,
  onClose,
  variant = "atlas",
}: ResourceDetailCardProps) {
  const meta = SST_CATEGORY_MAP.get(resource.category);
  const isGoogle = variant === "google";

  return (
    <aside
      aria-label="Live resource details and evidence"
      className={
        isGoogle
          ? "w-full max-w-sm rounded-xl border border-slate-300 bg-white/95 p-4 text-slate-900 shadow-xl backdrop-blur"
          : "atlas-card w-full max-w-sm rounded-lg p-4 text-ink"
      }
    >
      <div
        className={`flex items-start justify-between gap-2 border-b pb-2.5 ${
          isGoogle ? "border-slate-200" : "border-atlas-border"
        }`}
      >
        <div className="flex items-start gap-2.5">
          <SstIcon category={resource.category} size={28} />
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  isGoogle
                    ? "bg-slate-100 text-slate-700"
                    : "bg-parchment text-oxblood"
                }`}
              >
                {meta?.label ?? resource.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-200">
                <CalendarCheck className="h-3 w-3" /> {resource.dataYear} Live
              </span>
            </div>
            <h3 className="mt-1 text-base font-bold leading-snug">
              {resource.name}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close resource card"
          className="rounded p-1 hover:bg-black/5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-2 text-xs">
        <div className="flex items-center gap-1.5 opacity-80">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span>
            {resource.stateOrRegion ? `${resource.stateOrRegion} · ` : ""}
            {resource.latitude.toFixed(4)}°N, {resource.longitude.toFixed(4)}°E
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {resource.commodities.map((c) => (
            <span
              key={c}
              className={`rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${
                isGoogle
                  ? "border-slate-200 bg-slate-50 text-slate-800"
                  : "border-atlas-border bg-parchment/50 text-ink"
              }`}
            >
              {c}
            </span>
          ))}
        </div>

        {resource.description && (
          <p className="leading-relaxed opacity-90">{resource.description}</p>
        )}

        {(resource.operator || resource.outputOrCapacity) && (
          <div
            className={`rounded p-2 text-[11px] ${
              isGoogle ? "bg-slate-50" : "bg-parchment/40"
            }`}
          >
            {resource.operator && (
              <div>
                <strong>Operator:</strong> {resource.operator}
              </div>
            )}
            {resource.outputOrCapacity && (
              <div>
                <strong>Capacity / Output:</strong> {resource.outputOrCapacity}
              </div>
            )}
          </div>
        )}

        <div
          className={`border-t pt-2 ${
            isGoogle ? "border-slate-200" : "border-atlas-border"
          }`}
        >
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wide opacity-75">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Verified Live Sources ({resource.sources.length})
            </span>
            <span>Scraped {resource.fetchedAt.slice(0, 10)}</span>
          </div>

          <ul className="space-y-1.5">
            {resource.sources.map((src) => (
              <li key={src.url}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex items-center justify-between rounded border px-2.5 py-1.5 text-[11px] font-medium transition ${
                    isGoogle
                      ? "border-slate-200 bg-white text-blue-700 hover:bg-blue-50"
                      : "border-atlas-border bg-parchment/30 text-oxblood hover:bg-parchment"
                  }`}
                >
                  <span>
                    {src.label}
                    {src.lastModifiedAt
                      ? ` · Updated ${src.lastModifiedAt.slice(0, 10)}`
                      : ""}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
