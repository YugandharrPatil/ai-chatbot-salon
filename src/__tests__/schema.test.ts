import { describe, expect, it } from "vitest";
import {
  bookAppointmentSchema,
  checkAvailabilitySchema,
  getSalonInfoSchema,
  joinWaitlistSchema,
  vapiWebhookSchema,
} from "@/lib/vapi/schema";

describe("Salon Vapi Schemas", () => {
  it("validates check_availability input", () => {
    const res = checkAvailabilitySchema.safeParse({
      date: "2026-12-08",
      preferredTime: "afternoon",
      stylist_name: "Elena Rossi",
      service: "Balayage & Gloss",
    });
    expect(res.success).toBe(true);
  });

  it("validates book_appointment input and applies defaults", () => {
    const res = bookAppointmentSchema.parse({
      client_name: "Sophia Alvarez",
      client_phone: "+15551234567",
      service: "Balayage & Gloss",
      date: "2026-12-08",
      time_slot: "02:00 PM",
    });
    expect(res.is_new_client).toBe(false);
    expect(res.stylist_name).toBe("First Available");
  });

  it("validates join_waitlist input", () => {
    const res = joinWaitlistSchema.parse({
      client_name: "Olivia Harper",
      client_phone: "+15556781234",
      preferred_date: "2026-12-08",
      service: "Balayage & Gloss",
    });
    expect(res.preferred_time_slot).toBe("any");
    expect(res.stylist_preference).toBe("Any Stylist");
  });

  it("validates get_salon_info topics", () => {
    expect(getSalonInfoSchema.parse({ topic: "services" }).topic).toBe(
      "services",
    );
    expect(getSalonInfoSchema.parse({ topic: "stylists" }).topic).toBe(
      "stylists",
    );
    expect(getSalonInfoSchema.parse({}).topic).toBe("general");
  });

  it("validates vapiWebhookSchema tool-calls payload", () => {
    const res = vapiWebhookSchema.safeParse({
      message: {
        type: "tool-calls",
        call: { id: "call-1", customer: { number: "+15550001111" } },
        toolCalls: [
          {
            id: "tc-1",
            function: {
              name: "get_salon_info",
              arguments: { topic: "services" },
            },
          },
        ],
      },
    });
    expect(res.success).toBe(true);
  });
});
