import { beforeEach, describe, expect, it, vi } from "vitest";

const insertedRows: Array<Record<string, unknown>> = [];
let existingSelectRows: Array<Record<string, unknown>> = [];

vi.mock("@/lib/env", () => ({
  env: {
    SALON_NAME: "Lumière Hair & Beauty Studio",
  },
}));

vi.mock("@/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => existingSelectRows,
        }),
      }),
    }),
    insert: () => ({
      values: async (row: Record<string, unknown>) => {
        insertedRows.push(row);
      },
    }),
  },
}));

const sendAlertMock = vi.fn();
vi.mock("@/lib/notifications", () => ({
  sendSalonBookingAlert: (...args: unknown[]) => sendAlertMock(...args),
}));

import {
  handleBookAppointment,
  handleGetSalonInfo,
  handleJoinWaitlist,
} from "@/lib/vapi/handlers";

describe("Salon Vapi Handlers", () => {
  beforeEach(() => {
    insertedRows.length = 0;
    existingSelectRows = [];
    sendAlertMock.mockReset();
    sendAlertMock.mockResolvedValue({ success: true, channel: "console" });
  });

  it("books a salon appointment, uses callerPhoneFallback, and sends alert", async () => {
    const res = await handleBookAppointment(
      {
        client_name: "Aria Patel",
        is_new_client: true,
        service: "Balayage & Gloss",
        stylist_name: "Elena Rossi",
        date: "2026-12-08",
        time_slot: "02:00 PM",
      },
      "call-salon-1",
      "+15551234567",
    );

    expect(res.success).toBe(true);
    expect(res.appointmentId).toBeTruthy();
    expect(insertedRows).toHaveLength(1);
    expect(insertedRows[0].clientPhone).toBe("+15551234567");
    expect(insertedRows[0].service).toBe("Balayage & Gloss");
    expect(insertedRows[0].stylistName).toBe("Elena Rossi");
    expect(sendAlertMock).toHaveBeenCalledTimes(1);
  });

  it("returns existing appointment on duplicate vapiCallId without re-inserting", async () => {
    existingSelectRows = [
      {
        id: "apt_existing",
        clientName: "Aria Patel",
        service: "Balayage & Gloss",
        stylistName: "Elena Rossi",
        date: "2026-12-08",
        timeSlot: "02:00 PM",
      },
    ];

    const res = await handleBookAppointment(
      {
        client_name: "Aria Patel",
        client_phone: "+15551234567",
        service: "Balayage & Gloss",
        date: "2026-12-08",
        time_slot: "02:00 PM",
      },
      "call-dup",
    );

    expect(res.success).toBe(true);
    expect(res.duplicate).toBe(true);
    expect(insertedRows).toHaveLength(0);
  });

  it("adds client to VIP waitlist", async () => {
    const res = await handleJoinWaitlist(
      {
        client_name: "Olivia Harper",
        preferred_date: "2026-12-08",
        service: "Keratin Smoothing Treatment",
        stylist_preference: "Marcus Vance",
      },
      "+15556781234",
    );

    expect(res.success).toBe(true);
    expect(res.waitlistId).toBeTruthy();
    expect(insertedRows).toHaveLength(1);
    expect(insertedRows[0].stylistPreference).toBe("Marcus Vance");
  });

  it("returns salon services and stylists info", async () => {
    const servicesInfo = await handleGetSalonInfo({ topic: "services" });
    expect("services" in servicesInfo).toBe(true);
    if ("services" in servicesInfo && Array.isArray(servicesInfo.services)) {
      expect(servicesInfo.services.length).toBeGreaterThan(0);
    }

    const stylistsInfo = await handleGetSalonInfo({ topic: "stylists" });
    expect("stylists" in stylistsInfo).toBe(true);
    if ("stylists" in stylistsInfo && Array.isArray(stylistsInfo.stylists)) {
      const names = stylistsInfo.stylists.map((s) =>
        typeof s === "string" ? s : s.name,
      );
      expect(names).toContain("Elena Rossi");
    }
  });
});
