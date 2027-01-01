import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-parchment px-4 text-center text-ink">
      <div className="atlas-card max-w-md rounded-lg p-6">
        <h1 className="font-display text-3xl font-bold text-oxblood">
          Record Not Found
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          The historical record or route you requested does not exist on Kalantra.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded bg-oxblood px-4 py-2 text-sm font-semibold text-panel hover:bg-oxblood/90"
        >
          Return to Kalantra Atlas
        </Link>
      </div>
    </main>
  );
}
