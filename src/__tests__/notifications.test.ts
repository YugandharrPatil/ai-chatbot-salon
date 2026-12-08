import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  env: {
    SALON_NAME: "Lumière Hair & Beauty Studio",
    TELEGRAM_BOT_TOKEN: "",
    TELEGRAM_CHAT_ID: "",
  },
}));

import {
  escapeHtml,
  formatSalonBookingAlertHtml,
  sendSalonBookingAlert,
} from "@/lib/notifications";

describe("Salon Notifications", () => {
  it("escapes HTML characters safely", () => {
    expect(escapeHtml("<script>alert('x')</script>")).toBe(
      "&lt;script&gt;alert('x')&lt;/script&gt;",
    );
  });

  it("formats salon appointment alert HTML", () => {
    const html = formatSalonBookingAlertHtml({
      appointmentId: "apt_123",
      clientName: "Chloe Bennett",
      clientPhone: "+15552348901",
      isNewClient: true,
      service: "Balayage & Gloss",
      stylistName: "Elena Rossi",
      date: "2026-12-08",
      timeSlot: "02:00 PM",
      notes: "Warm honey tone",
    });

    expect(html).toContain("NEW SALON APPOINTMENT BOOKED");
    expect(html).toContain("Chloe Bennett (New Client)");
    expect(html).toContain("Balayage &amp; Gloss");
    expect(html).toContain("Elena Rossi");
  });

  it("falls back to console when Telegram is not configured", async () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    const res = await sendSalonBookingAlert({
      appointmentId: "apt_456",
      clientName: "Maya Lin",
      isNewClient: false,
      service: "Signature Haircut & Blowout",
      stylistName: "Marcus Vance",
      date: "2026-12-08",
      timeSlot: "10:30 AM",
    });
    expect(res.success).toBe(true);
    expect(res.channel).toBe("console");
    spy.mockRestore();
  });
});
