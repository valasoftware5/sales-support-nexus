import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  canUseSalesFollowUpAdvisor,
  FOLLOWUP_MANAGER_ROLES,
  leadFollowUpInputSchema,
  type LeadFollowUpResult,
} from "./lead-followup";

export const recommendLeadFollowUp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => leadFollowUpInputSchema.parse(input))
  .handler(async ({ data, context }): Promise<LeadFollowUpResult> => {
    const roleChecks = await Promise.all(
      FOLLOWUP_MANAGER_ROLES.map(async (role) => {
        const { data: isAllowed, error } = await context.supabase.rpc("has_role", {
          _user_id: context.userId,
          _role: role,
        });
        return { role, isAllowed: isAllowed === true, failed: error !== null };
      }),
    );

    if (roleChecks.some((check) => check.failed)) {
      return { ok: false, message: "Manager access could not be verified. Please try again." };
    }

    const allowedRoles = roleChecks.filter((check) => check.isAllowed).map((check) => check.role);
    if (!canUseSalesFollowUpAdvisor(allowedRoles)) {
      return {
        ok: false,
        message: "This advisor is available to Sales Support Managers and workspace admins.",
      };
    }

    const { generateLeadFollowUpRecommendation } = await import("./lead-followup.server");
    return generateLeadFollowUpRecommendation(data);
  });