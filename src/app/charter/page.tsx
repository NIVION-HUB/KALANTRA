import { ArrowLeft, BookOpenCheck, Scale, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function CharterPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-ink">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-oxblood hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Kalantra Atlas
      </Link>

      <article className="atlas-card mt-4 space-y-6 rounded-lg p-6">
        <header className="border-b border-atlas-border pb-4">
          <h1 className="font-display text-3xl font-bold text-ink">
            Kalantra Editorial Charter, Evidence Policy & Legal Governance
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Zero political editorializing · Mandatory proof under every event & connection · Reader-chosen perspectives
          </p>
        </header>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-oxblood">
            <BookOpenCheck className="h-5 w-5" /> 1. Evidence Under Every Node & Connection
          </h2>
          <p className="text-sm leading-relaxed">
            No event, causal link, historical person, boundary snapshot, or perspective can publish on Kalantra without verifiable citations (DOI, ISBN, Archive Call Number, Wikidata/IIIF manifest, or SHA-256 verified proof extract) enforced at the API and PostgreSQL trigger layers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-oxblood">
            <Scale className="h-5 w-5" /> 2. Two-Community Perspectives & Reader Choice
          </h2>
          <p className="text-sm leading-relaxed">
            Kalantra separates documented physical/archival records from community and historiographical interpretations. Where communities or historians hold differing views, each perspective is presented calmly, backed by its own sources, and clearly badged (Archival Consensus, Scholarly Debated, or Community Tradition / Faith). Readers judge for themselves and can choose any Reading Lens to follow.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-oxblood">
            <ShieldCheck className="h-5 w-5" /> 3. Boundary Compliance & Grievance Redressal
          </h2>
          <p className="text-sm leading-relaxed">
            All Indian external boundary depictions are configured to follow official Survey of India geometries before public border layers are activated. Content disputes, bias reports, or statutory takedown requests are tracked with 7-day SLA resolution (and accelerated escalation for statutory orders) under India IT Rules governance.
          </p>
        </section>
      </article>
    </main>
  );
}
