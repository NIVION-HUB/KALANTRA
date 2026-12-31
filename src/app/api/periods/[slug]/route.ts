import { NextResponse } from "next/server";
import {
  CAUSAL_LINKS,
  COUNTRIES,
  ERAS,
  EVENTS,
  PERSONS,
  REALMS,
  SOURCES,
} from "@/data/seedCorpus";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const isAll = slug === "all";
  const matchedEra = isAll ? null : ERAS.find((e) => e.slug === slug);

  if (!isAll && !matchedEra) {
    return NextResponse.json({ error: `Era '${slug}' not found` }, { status: 404 });
  }

  const events = isAll
    ? EVENTS
    : EVENTS.filter((ev) => ev.eraId === matchedEra!.id);

  const eventIdSet = new Set(events.map((e) => e.id));
  const links = CAUSAL_LINKS.filter(
    (l) => isAll || eventIdSet.has(l.causeId) || eventIdSet.has(l.effectId)
  );

  return NextResponse.json({
    era: matchedEra,
    eras: ERAS,
    countries: COUNTRIES,
    events,
    links,
    sources: SOURCES,
    persons: PERSONS,
    realms: REALMS,
  });
}
