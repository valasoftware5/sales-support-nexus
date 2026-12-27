import { z } from "zod";

export const FOLLOWUP_MANAGER_ROLES = [
  "sales_support_manager",
  "super_admin",
  "admin",
  "boss_owner",
] as const;

export const canUseSalesFollowUpAdvisor = (roles: readonly string[]) =>
  roles.some((role) => FOLLOWUP_MANAGER_ROLES.some((managerRole) => managerRole === role));

export const leadFollowUpInputSchema = z.object({
  contactName: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(160),
  stage: z.enum(["new", "contacted", "qualified", "proposal", "negotiation"]),
  source: z.enum(["website", "referral", "linkedin", "phone", "email", "other", "not_provided"]),
  dealValue: z.number().finite().min(0).max(1_000_000_000).nullable(),
  daysSinceLastContact: z.number().int().min(0).max(3650).nullable(),
  lastInteraction: z.string().trim().max(1800),
  objective: z.string().trim().max(1200),
});

export const leadFollowUpRecommendationSchema = z.object({
  priority: z.enum(["urgent", "high", "normal", "low"]),
  action: z.string().trim().min(1).max(240),
  timing: z.string().trim().min(1).max(120),
  channel: z.enum(["call", "email", "whatsapp", "linkedin", "meeting", "other"]),
  rationale: z.string().trim().min(1).max(700),
  suggestedMessage: z.string().trim().min(1).max(900),
  followUpIfNoResponse: z.string().trim().min(1).max(400),
});

export type LeadFollowUpInput = z.infer<typeof leadFollowUpInputSchema>;
export type LeadFollowUpRecommendation = z.infer<typeof leadFollowUpRecommendationSchema>;

export type LeadFollowUpResult =
  | { ok: true; recommendation: LeadFollowUpRecommendation }
  | { ok: false; message: string };