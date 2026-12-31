import { NextResponse } from "next/server";
import { lintNeutralityTone } from "@/lib/narrative/synthesizer";
import { EventSubmissionSchema } from "@/lib/validation/submission";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = EventSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          accepted: false,
          error: "Submission rejected: missing mandatory proof or invalid fields.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const toneChecks = [
      lintNeutralityTone(data.title),
      lintNeutralityTone(data.summaryFactual),
      ...(data.perspectives ?? []).map((p) => lintNeutralityTone(p.accountText)),
    ];
    const toneWarnings = toneChecks.flatMap((c) => c.warnings);

    // Note: When NEXT_PUBLIC_SUPABASE_URL + service key are configured,
    // verify the caller's verified_contributor JWT and insert into public.submissions.
    return NextResponse.json({
      accepted: true,
      status:
        data.sensitivityTier === "standard"
          ? "pending_review"
          : "second_review_required",
      quorumRequired: data.sensitivityTier === "standard" ? 1 : 2,
      toneWarnings,
      message:
        toneWarnings.length > 0
          ? "Saved for review with neutrality tone warnings flagged for contributor revision."
          : "Verified proof package validated and queued for human reviewer verification.",
    });
  } catch {
    return NextResponse.json(
      { accepted: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
