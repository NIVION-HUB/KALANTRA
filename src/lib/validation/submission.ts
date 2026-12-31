import { z } from "zod";

export const SourceInputSchema = z
  .object({
    authorOrCreator: z.string().trim().min(2, "Author or archive creator is required"),
    title: z.string().trim().min(3, "Source title is required"),
    publicationArchive: z.string().trim().optional(),
    yearPublished: z.number().int().optional(),
    kind: z.enum([
      "primary_archival",
      "archaeological",
      "epigraphic",
      "numismatic",
      "primary_chronicle",
      "secondary_peer_reviewed",
      "community_text",
      "oral_tradition_record",
    ]),
    externalResolver: z.enum([
      "doi",
      "isbn",
      "wikidata",
      "iiif",
      "archive_org",
      "url",
      "physical_archive",
    ]),
    pageOrFolio: z.string().trim().min(1, "Page, folio, verse, or section locator is required"),
    isbnOrDoi: z.string().trim().optional(),
    wikidataQid: z.string().trim().optional(),
    iiifManifestUrl: z.string().url().optional().or(z.literal("")),
    archiveCallNumber: z.string().trim().optional(),
    url: z.string().url().optional().or(z.literal("")),
    proofSha256: z
      .string()
      .regex(/^[a-fA-F0-9]{64}$/, "Proof SHA-256 hash must be 64 hex characters")
      .optional()
      .or(z.literal("")),
    excerptQuote: z.string().trim().max(1500).optional(),
  })
  .refine(
    (s) =>
      Boolean(
        s.isbnOrDoi ||
          s.wikidataQid ||
          s.iiifManifestUrl ||
          s.archiveCallNumber ||
          s.url ||
          s.proofSha256
      ),
    {
      message:
        "Every source must include at least one verifiable locator: DOI/ISBN, Wikidata QID, IIIF URL, archive call number, URL, or SHA-256 proof upload.",
    }
  );

export const PerspectiveSubmissionSchema = z.object({
  heldByLabel: z.string().trim().min(3, "Specify which community, tradition, or school holds this view"),
  perspectiveCategory: z.enum([
    "historiographical",
    "archaeological_interpretation",
    "community_tradition",
    "textual_chronology",
  ]),
  stanceSummary: z.string().trim().min(10).max(200),
  accountText: z.string().trim().min(40, "Write a fair, calm explanation of this perspective"),
  evidenceGrade: z.enum([
    "archival_consensus",
    "scholarly_debated",
    "community_tradition_or_belief",
  ]),
  proposedStartYear: z
    .number()
    .int()
    .refine((y) => y !== 0, "Year 0 does not exist")
    .optional(),
  sources: z.array(SourceInputSchema).min(1, "At least one source is required under every perspective"),
});

export const EventSubmissionSchema = z.object({
  charterAccepted: z.literal(true, {
    errorMap: () => ({
      message: "You must accept the Kalantra Non-Political Neutrality & Evidence Charter",
    }),
  }),
  targetType: z.enum(["event", "link", "perspective"]),
  sensitivityTier: z.enum(["standard", "sensitive", "highly_contested"]),
  title: z.string().trim().min(4),
  summaryFactual: z.string().trim().min(40),
  startYear: z
    .number()
    .int()
    .refine((y) => y !== 0, "Year 0 does not exist; use -1 for 1 BCE"),
  startMonth: z.number().int().min(1).max(12).optional(),
  circaMinYear: z.number().int().refine((y) => y !== 0).optional(),
  circaMaxYear: z.number().int().refine((y) => y !== 0).optional(),
  datePrecision: z.enum([
    "day",
    "month",
    "year",
    "decade",
    "century",
    "millennium",
    "circa",
    "geological_ka_ma",
  ]),
  datingMethod: z.enum([
    "archival_record",
    "epigraphic",
    "numismatic",
    "radiocarbon_c14",
    "luminescence_osl",
    "cosmogenic_esr",
    "stratigraphy",
    "textual_tradition",
    "oral_tradition",
  ]),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  historicalPlaceName: z.string().trim().optional(),
  locationName: z.string().trim().min(2),
  primaryCountryCode: z.string().trim().min(2).max(4),
  macroRegion: z.enum([
    "north",
    "south",
    "east",
    "west",
    "central",
    "northeast",
    "himalayan",
    "maritime_overseas",
    "global",
  ]),
  sources: z
    .array(SourceInputSchema)
    .min(1, "At least one verified proof & source is mandatory before submission"),
  perspectives: z.array(PerspectiveSubmissionSchema).optional(),
  aiAssisted: z.boolean().default(false),
});

export type EventSubmissionInput = z.infer<typeof EventSubmissionSchema>;
