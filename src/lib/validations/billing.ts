import * as z from "zod";

// The browser sends a period, never a price ID, so nobody can choose another price.
export const billingPeriodSchema = z.enum(["monthly", "yearly"]);

export type BillingPeriod = z.infer<typeof billingPeriodSchema>;
