import { z } from "zod";

export const email = z.string().trim().toLowerCase().email().max(200);
export const shortText = z.string().trim().min(1).max(300);
export const longText = z.string().trim().max(20000);
export const optionalText = z.string().trim().max(5000).optional().nullable();

export const contactSchema = z.object({
  type: z.enum(["GENERAL", "PARTNERSHIP", "VOLUNTEER", "MEDIA"]),
  name: shortText,
  email,
  subject: shortText,
  message: z.string().trim().min(10).max(5000),
});

export const volunteerSchema = z.object({
  name: shortText,
  email,
  phone: z.string().trim().min(6).max(40),
  interests: shortText,
  skills: optionalText,
});

export const donationSchema = z
  .object({
    amount: z.number().int().min(500, "Minimum donation is 5").max(5_000_000),
    // Projects and campaigns are budgeted in USD. Accepting other currencies
    // without an FX ledger would make every aggregate financially incorrect.
    currency: z.literal("USD").default("USD"),
    type: z.enum(["GENERAL", "PROJECT"]).default("GENERAL"),
    projectId: z.string().trim().optional().nullable(),
    campaignId: z.string().trim().optional().nullable(),
    donorName: z.string().trim().max(200).optional().nullable(),
    donorEmail: email.optional().nullable(),
    anonymous: z.boolean().optional(),
    consent: z.boolean().optional(),
    locale: z.enum(["ar", "en"]).default("ar"),
    idempotencyKey: z.string().trim().min(8).max(100).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.type === "PROJECT" && !value.projectId) {
      ctx.addIssue({ code: "custom", path: ["projectId"], message: "Project selection required" });
    }
    if (!value.anonymous && !value.donorEmail) {
      ctx.addIssue({ code: "custom", path: ["donorEmail"], message: "Email required for receipt" });
    }
  });

export type DonationInput = z.infer<typeof donationSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});

export const projectSchema = z.object({
  titleEn: shortText,
  titleAr: shortText,
  descEn: longText.default(""),
  descAr: longText.default(""),
  sectorId: z.string().optional().nullable(),
  programId: z.string().optional().nullable(),
  location: z.string().trim().max(120).default("Gaza"),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]).default("PLANNED"),
  targetBeneficiaries: z.coerce.number().int().min(0).default(0),
  budget: z.coerce.number().int().min(0).default(0),
  spent: z.coerce.number().int().min(0).default(0),
  progress: z.coerce.number().int().min(0).max(100).default(0),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  published: z.boolean().default(false),
});

export const programSchema = z.object({
  titleEn: shortText,
  titleAr: shortText,
  descEn: longText.default(""),
  descAr: longText.default(""),
  objectivesEn: longText.default(""),
  objectivesAr: longText.default(""),
  sectorId: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"]).default("DRAFT"),
  published: z.boolean().default(false),
});

export const campaignSchema = z.object({
  titleEn: shortText,
  titleAr: shortText,
  descEn: longText.default(""),
  descAr: longText.default(""),
  target: z.coerce.number().int().min(0).default(0),
  deadline: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "ACTIVE", "COMPLETED", "ARCHIVED"]).default("DRAFT"),
  projectId: z.string().optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
});

export const articleSchema = z.object({
  titleEn: shortText,
  titleAr: shortText,
  excerptEn: z.string().trim().max(600).default(""),
  excerptAr: z.string().trim().max(600).default(""),
  bodyEn: longText.default(""),
  bodyAr: longText.default(""),
  category: shortText,
  tags: z.string().trim().max(300).default(""),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  status: z.enum(["DRAFT", "PENDING", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export const beneficiarySchema = z.object({
  fullName: shortText,
  nationalId: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(6).max(40),
  familySize: z.coerce.number().int().min(1).max(50).default(1),
  status: z.enum(["REGISTERED", "ASSESSED", "ASSISTED", "CLOSED"]).default("REGISTERED"),
  notes: optionalText,
  projectId: z.string().optional().nullable(),
});

export function parseOrThrow<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const err = new Error(issue?.message ?? "Invalid input") as Error & { status?: number; code?: string };
    err.status = 422;
    err.code = "VALIDATION_ERROR";
    throw err;
  }
  return result.data;
}
