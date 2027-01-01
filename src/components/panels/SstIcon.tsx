"use client";

import { SST_CATEGORY_MAP } from "@/lib/scrapers/sstCategories";
import type { SstCategoryId } from "@/types/resources";

export function SstIcon({
  category,
  size = 18,
}: {
  category: SstCategoryId;
  size?: number;
}) {
  const meta = SST_CATEGORY_MAP.get(category);
  const color = meta?.color ?? "#3B2A1E";
  const text = meta?.badgeText ?? "•";

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        fontSize: Math.max(8, Math.round(size * 0.48)),
      }}
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-white font-bold text-white shadow-sm"
    >
      {text}
    </span>
  );
}
