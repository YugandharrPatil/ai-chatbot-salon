import { z } from "zod";

/**
 * Tool 1: Check open salon chair slots
 */
export const checkAvailabilitySchema = z.object({
  date: z
    .string()
    .optional()
    .describe("Date in YYYY-MM-DD format (defaults to today)"),
  preferredTime: z
    .string()
    .optional()
    .describe(
      "Preferred time of day like 'morning', 'afternoon', or specific hour",
    ),
  stylist_name: z
    .string()
    .optional()
    .describe(
      "Optional preferred stylist name (e.g. Elena Rossi, Marcus Vance, Sora Takahashi)",
    ),
  service: z
    .string()
    .optional()
    .describe(
      "Optional requested salon service (e.g. Balayage & Gloss, Signature Haircut & Blowout)",
    ),
});

export type CheckAvailabilityInput = z.infer<typeof checkAvailabilitySchema>;

/**
 * Tool 2: Book a salon appointment
 */
export const bookAppointmentSchema = z.object({
  client_name: z.string().min(1, "Client full name is required"),
  client_phone: z.string().optional(),
  is_new_client: z.boolean().default(false),
  service: z
    .string()
    .min(
      1,
      "Salon service is required (e.g. Signature Haircut & Blowout, Balayage & Gloss)",
    ),
  stylist_name: z.string().default("First Available"),
  date: z.string().min(1, "Appointment date in YYYY-MM-DD format is required"),
  time_slot: z
    .string()
    .min(1, "Selected time slot is required, e.g. '09:00 AM' or '02:00 PM'"),
  notes: z.string().optional(),
});

export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;

/**
 * Tool 3: Join VIP waitlist when requested slot is full
 */
export const joinWaitlistSchema = z.object({
  client_name: z.string().min(1, "Client full name is required"),
  client_phone: z.string().min(7, "Callback phone number is required"),
  preferred_date: z.string().min(1, "Preferred date in YYYY-MM-DD format"),
  preferred_time_slot: z.string().default("any"),
  service: z.string().min(1, "Requested salon service is required"),
  stylist_preference: z.string().default("Any Stylist"),
});

export type JoinWaitlistInput = z.infer<typeof joinWaitlistSchema>;

/**
 * Tool 4: Salon information questions
 */
export const getSalonInfoSchema = z.object({
  topic: z
    .enum(["services", "stylists", "hours", "location", "policies", "general"])
    .default("general"),
});

export type GetSalonInfoInput = z.infer<typeof getSalonInfoSchema>;

/**
 * Vapi Webhook payload wrapper
 */
export const vapiWebhookSchema = z.object({
  message: z.object({
    type: z.string(),
    call: z
      .object({
        id: z.string().optional(),
        customer: z
          .object({
            number: z.string().optional(),
          })
          .optional(),
      })
      .optional(),
    toolCalls: z
      .array(
        z.object({
          id: z.string(),
          type: z.string().optional(),
          function: z.object({
            name: z.string(),
            arguments: z.union([z.record(z.string(), z.unknown()), z.string()]),
          }),
        }),
      )
      .optional(),
    summary: z.string().optional(),
    transcript: z.string().optional(),
  }),
});

export type VapiWebhookPayload = z.infer<typeof vapiWebhookSchema>;
