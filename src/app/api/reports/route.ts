import { NextResponse } from "next/server";
import { z } from "zod";

const ReportSchema = z.object({
  entityType: z.enum(["event", "link", "perspective", "person", "realm"]),
  entityId: z.number().int().positive(),
  category: z.enum([
    "factual_error",
    "missing_perspective",
    "biased_tone",
    "broken_source",
    "boundary_issue",
    "legal_takedown",
  ]),
  description: z.string().trim().min(10).max(2000),
  suggestedSourceUrl: z.string().url().optional().or(z.literal("")),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid report details", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const slaDays = parsed.data.category === "legal_takedown" ? 1 : 7;
    const slaDueAt = new Date(Date.now() + slaDays * 86_400_000).toISOString();

    return NextResponse.json({
      received: true,
      status: "open",
      slaDueAt,
      message:
        "Report logged with SLA tracking for editorial/grievance review.",
    });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
