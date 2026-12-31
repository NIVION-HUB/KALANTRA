import type { CausalLinkRecord, EventRecord, ReadingLens } from "@/types/kalantra";

export type CauseImpactStatus =
  | "normal"
  | "removed"
  | "weakened"
  | "no_recorded_support";

export interface EventCausalImpact {
  eventId: number;
  status: CauseImpactStatus;
  totalCauses: number;
  remainingCauses: number;
}

/**
 * Filters causal edges according to the reader's selected Reading Lens.
 * - evidence_only: baseline high/moderate consensus links only (perspectiveId === null, strength !== 'disputed')
 * - all_perspectives: all baseline links + clearly tagged perspective-specific causal forks
 * - perspective: baseline links + links belonging exclusively to the reader's chosen perspective
 */
export function filterLinksByLens(
  links: CausalLinkRecord[],
  events: EventRecord[],
  lens: ReadingLens
): CausalLinkRecord[] {
  if (lens.mode === "all_perspectives") {
    return links;
  }

  if (lens.mode === "evidence_only") {
    return links.filter(
      (link) => link.perspectiveId == null && link.strength !== "disputed"
    );
  }

  const perspectiveById = new Map<number, string>();
  for (const ev of events) {
    for (const p of ev.perspectives) {
      perspectiveById.set(p.id, p.groupSlug);
    }
  }

  return links.filter((link) => {
    if (link.perspectiveId == null) return true;
    const slug =
      link.perspectiveGroupSlug ?? perspectiveById.get(link.perspectiveId);
    return slug === lens.groupSlug;
  });
}

/**
 * Cycle-safe "Remove-a-Cause" simulation across the currently active lens graph.
 * Propagates forward from removed events:
 * - Downstream events losing some incoming causes become 'weakened'
 * - Downstream events losing all incoming causes become 'no_recorded_support'
 *   and also cease providing recorded support downstream (without infinite loops on cycles).
 */
export function simulateRemoveCause(
  removedEventIds: Set<number>,
  events: EventRecord[],
  activeLinks: CausalLinkRecord[]
): Map<number, EventCausalImpact> {
  const incomingByEvent = new Map<number, number[]>();
  const outgoingByEvent = new Map<number, number[]>();

  for (const ev of events) {
    incomingByEvent.set(ev.id, []);
    outgoingByEvent.set(ev.id, []);
  }

  for (const link of activeLinks) {
    const incoming = incomingByEvent.get(link.effectId);
    if (incoming) incoming.push(link.causeId);

    const outgoing = outgoingByEvent.get(link.causeId);
    if (outgoing) outgoing.push(link.effectId);
  }

  // Cascade nodes that have zero recorded support left (cycle-safe monotonic closure)
  const unsupportedClosure = new Set<number>(removedEventIds);
  const queue: number[] = [...removedEventIds];
  const queued = new Set<number>(removedEventIds);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const neighbors = outgoingByEvent.get(current) ?? [];

    for (const nextId of neighbors) {
      if (unsupportedClosure.has(nextId)) continue;
      const causes = incomingByEvent.get(nextId) ?? [];
      if (causes.length === 0) continue;

      const remaining = causes.filter((c) => !unsupportedClosure.has(c)).length;
      if (remaining === 0) {
        unsupportedClosure.add(nextId);
        if (!queued.has(nextId)) {
          queued.add(nextId);
          queue.push(nextId);
        }
      }
    }
  }

  const result = new Map<number, EventCausalImpact>();
  for (const ev of events) {
    const causes = incomingByEvent.get(ev.id) ?? [];
    const totalCauses = causes.length;

    if (removedEventIds.has(ev.id)) {
      result.set(ev.id, {
        eventId: ev.id,
        status: "removed",
        totalCauses,
        remainingCauses: 0,
      });
      continue;
    }

    const remainingCauses = causes.filter(
      (causeId) => !unsupportedClosure.has(causeId)
    ).length;

    let status: CauseImpactStatus = "normal";
    if (totalCauses > 0 && remainingCauses === 0) {
      status = "no_recorded_support";
    } else if (totalCauses > 0 && remainingCauses < totalCauses) {
      status = "weakened";
    }

    result.set(ev.id, {
      eventId: ev.id,
      status,
      totalCauses,
      remainingCauses,
    });
  }

  return result;
}
