import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { appointments, recoveryAuditLogs, waitlist } from "@/db/schema";
import { env } from "@/lib/env";
import { sendSalonBookingAlert } from "@/lib/notifications";
import {
  ALL_SALON_SLOTS,
  SALON_HOURS,
  SALON_LOCATION,
  SALON_POLICIES,
  SALON_SERVICES,
  SALON_STYLISTS,
} from "@/lib/salon-catalog";
import {
  bookAppointmentSchema,
  checkAvailabilitySchema,
  getSalonInfoSchema,
  joinWaitlistSchema,
} from "./schema";

function parseJsonArgs(
  rawArgs: unknown,
): { ok: true; data: unknown } | { ok: false; error: string } {
  if (typeof rawArgs !== "string") {
    return { ok: true, data: rawArgs ?? {} };
  }
  try {
    return { ok: true, data: JSON.parse(rawArgs) };
  } catch {
    return {
      ok: false,
      error: "Invalid JSON arguments provided. Please retry with valid JSON.",
    };
  }
}

export async function handleCheckAvailability(rawArgs: unknown) {
  try {
    const raw = parseJsonArgs(rawArgs);
    if (!raw.ok) {
      return { error: raw.error, availableSlots: ["10:30 AM", "02:00 PM"] };
    }
    const input = checkAvailabilitySchema.parse(raw.data || {});
    const targetDate = input.date || new Date().toISOString().split("T")[0];

    const conditions = [
      eq(appointments.date, targetDate),
      eq(appointments.status, "confirmed"),
    ];
    if (input.stylist_name) {
      conditions.push(eq(appointments.stylistName, input.stylist_name));
    }

    const booked = await db
      .select({ timeSlot: appointments.timeSlot })
      .from(appointments)
      .where(and(...conditions));

    const bookedSlots = new Set(booked.map((b) => b.timeSlot));
    const availableSlots = ALL_SALON_SLOTS.filter(
      (slot) => !bookedSlots.has(slot),
    );

    return {
      date: targetDate,
      stylist: input.stylist_name || "Any Stylist",
      service: input.service || "Any Service",
      totalAvailable: availableSlots.length,
      availableSlots:
        availableSlots.length > 0 ? availableSlots : ["No slots open today"],
      recommendation:
        availableSlots.length > 0
          ? `We have openings at ${availableSlots.slice(0, 3).join(", ")}.`
          : "That day is fully booked, but we can add the client to our VIP waitlist for automatic cancellation recovery.",
    };
  } catch (err) {
    console.error("[Tool checkAvailability] Error:", err);
    return {
      error: "Could not fetch salon availability at this moment",
      fallbackSlots: ["10:30 AM", "02:00 PM"],
    };
  }
}

export async function handleBookAppointment(
  rawArgs: unknown,
  callId?: string,
  callerPhoneFallback?: string,
) {
  try {
    const raw = parseJsonArgs(rawArgs);
    if (!raw.ok) {
      return { success: false, message: raw.error };
    }

    const parsed = bookAppointmentSchema.safeParse(raw.data);
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `${i.path.join(".") || "input"}: ${i.message}`)
        .join("; ");
      return {
        success: false,
        message: `Missing or invalid booking details (${issues}). Please collect the required details from the caller and try again.`,
      };
    }

    const input = parsed.data;
    const clientPhone = input.client_phone?.trim() || callerPhoneFallback || "";
    if (clientPhone.length < 7) {
      return {
        success: false,
        message:
          "Missing callback phone number. Please ask the caller for their phone number and try again.",
      };
    }

    // Idempotency: avoid duplicate bookings if Vapi retries for the same call
    if (callId) {
      const existingByCall = await db
        .select()
        .from(appointments)
        .where(eq(appointments.vapiCallId, callId))
        .limit(1);

      if (existingByCall.length > 0) {
        const existingApt = existingByCall[0];
        return {
          success: true,
          duplicate: true,
          appointmentId: existingApt.id,
          confirmation: `Appointment is already confirmed for ${existingApt.clientName} (${existingApt.service} with ${existingApt.stylistName}) on ${existingApt.date} at ${existingApt.timeSlot}.`,
        };
      }
    }

    // Check if slot is already taken
    const existing = await db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.date, input.date),
          eq(appointments.timeSlot, input.time_slot),
          eq(appointments.status, "confirmed"),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      return {
        success: false,
        message: `Sorry, ${input.time_slot} on ${input.date} was just booked. Would you like to check another time slot or join our VIP waitlist?`,
      };
    }

    const appointmentId = `apt_${nanoid(8)}`;
    const notes = input.notes || "Booked via Maya AI Salon Concierge";
    await db.insert(appointments).values({
      id: appointmentId,
      clientName: input.client_name,
      clientPhone,
      isNewClient: input.is_new_client,
      service: input.service,
      stylistName: input.stylist_name,
      date: input.date,
      timeSlot: input.time_slot,
      status: "confirmed",
      vapiCallId: callId || null,
      notes,
    });

    await sendSalonBookingAlert({
      appointmentId,
      clientName: input.client_name,
      clientPhone,
      isNewClient: input.is_new_client,
      service: input.service,
      stylistName: input.stylist_name,
      date: input.date,
      timeSlot: input.time_slot,
      notes,
    });

    return {
      success: true,
      appointmentId,
      confirmation: `Appointment confirmed for ${input.client_name}: ${input.service} with ${input.stylist_name} on ${input.date} at ${input.time_slot}.`,
      instructions: input.is_new_client
        ? "As a new client, you'll receive $20 off your first cut or color service—please arrive 10 minutes early to enjoy a complimentary espresso or matcha."
        : "We look forward to welcoming you back to the studio!",
    };
  } catch (err) {
    console.error("[Tool bookAppointment] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to book appointment",
    };
  }
}

export async function handleJoinWaitlist(
  rawArgs: unknown,
  callerPhoneFallback?: string,
) {
  try {
    const raw = parseJsonArgs(rawArgs);
    if (!raw.ok) {
      return { success: false, message: raw.error };
    }

    const dataObj =
      typeof raw.data === "object" && raw.data !== null ? { ...raw.data } : {};
    if (!("client_phone" in dataObj) && callerPhoneFallback) {
      (dataObj as Record<string, unknown>).client_phone = callerPhoneFallback;
    }

    const parsed = joinWaitlistSchema.safeParse(dataObj);
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `${i.path.join(".") || "input"}: ${i.message}`)
        .join("; ");
      return {
        success: false,
        message: `Missing waitlist details (${issues}). Please collect the client's name, phone, preferred date, and service.`,
      };
    }

    const input = parsed.data;
    const waitlistId = `wait_${nanoid(8)}`;

    await db.insert(waitlist).values({
      id: waitlistId,
      clientName: input.client_name,
      clientPhone: input.client_phone,
      preferredDate: input.preferred_date,
      preferredTimeSlot: input.preferred_time_slot,
      service: input.service,
      stylistPreference: input.stylist_preference,
      status: "waiting",
    });

    return {
      success: true,
      waitlistId,
      message: `${input.client_name} has been added to our VIP waitlist for ${input.service} on ${input.preferred_date}. If a chair opens up, we'll notify you right away.`,
    };
  } catch (err) {
    console.error("[Tool joinWaitlist] Error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to join waitlist",
    };
  }
}

export async function handleGetSalonInfo(rawArgs: unknown) {
  const raw = parseJsonArgs(rawArgs);
  const input = getSalonInfoSchema.parse(raw.ok ? raw.data || {} : {});

  switch (input.topic) {
    case "services":
      return {
        services: SALON_SERVICES.map((s) => ({
          name: s.name,
          category: s.category,
          durationMinutes: s.durationMinutes,
          price: `$${s.priceUsd}`,
          description: s.description,
        })),
      };
    case "stylists":
      return {
        stylists: SALON_STYLISTS.map((st) => ({
          name: st.name,
          role: st.role,
          specialties: st.specialties,
        })),
      };
    case "hours":
      return { hours: SALON_HOURS };
    case "location":
      return {
        address: SALON_LOCATION.address,
        amenities: SALON_LOCATION.amenities,
      };
    case "policies":
      return {
        newClientOffer: SALON_POLICIES.newClientOffer,
        cancellation: SALON_POLICIES.cancellation,
      };
    default:
      return {
        salonName: env.SALON_NAME,
        hours: SALON_HOURS,
        address: SALON_LOCATION.address,
        stylists: SALON_STYLISTS.map((st) => `${st.name} (${st.role})`),
        popularServices: SALON_SERVICES.slice(0, 4).map(
          (s) => `${s.name} ($${s.priceUsd})`,
        ),
      };
  }
}

/**
 * Handle Cancellation & Instant VIP Waitlist Recovery
 */
export async function handleProcessCancellation(appointmentId: string) {
  const apt = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .get();

  if (!apt) {
    return { success: false, error: "Appointment not found" };
  }

  await db
    .update(appointments)
    .set({ status: "cancelled" })
    .where(eq(appointments.id, appointmentId));

  await db.insert(recoveryAuditLogs).values({
    id: `log_${nanoid(8)}`,
    appointmentId: apt.id,
    originalClient: apt.clientName,
    slot: apt.timeSlot,
    date: apt.date,
    action: "cancellation_detected",
    message: `Client ${apt.clientName} cancelled ${apt.service} (${apt.timeSlot} on ${apt.date}). Scanning VIP waitlist...`,
  });

  const candidate = await db
    .select()
    .from(waitlist)
    .where(
      and(eq(waitlist.status, "waiting"), eq(waitlist.preferredDate, apt.date)),
    )
    .get();

  if (!candidate) {
    return {
      success: true,
      freedSlot: apt.timeSlot,
      date: apt.date,
      recovered: false,
      message: `Chair at ${apt.timeSlot} freed. No waiting client matched this date.`,
    };
  }

  const recoveryAptId = `apt_${nanoid(8)}`;
  await db.insert(appointments).values({
    id: recoveryAptId,
    clientName: candidate.clientName,
    clientPhone: candidate.clientPhone,
    isNewClient: false,
    service: candidate.service,
    stylistName:
      !candidate.stylistPreference ||
      candidate.stylistPreference === "Any Stylist" ||
      candidate.stylistPreference === "Any Available"
        ? apt.stylistName
        : candidate.stylistPreference,
    date: apt.date,
    timeSlot: apt.timeSlot,
    status: "confirmed",
    notes: `Recovered automatically from VIP waitlist (Freed by ${apt.clientName})`,
    recoveredByWaitlistId: candidate.id,
  });

  await db
    .update(waitlist)
    .set({
      status: "claimed",
      offeredAt: new Date().toISOString(),
    })
    .where(eq(waitlist.id, candidate.id));

  await db
    .update(appointments)
    .set({ recoveredByWaitlistId: candidate.id })
    .where(eq(appointments.id, appointmentId));

  await db.insert(recoveryAuditLogs).values({
    id: `log_${nanoid(8)}`,
    appointmentId: recoveryAptId,
    originalClient: apt.clientName,
    slot: apt.timeSlot,
    date: apt.date,
    action: "slot_recovered",
    message: `Empty chair filled! Waitlisted client ${candidate.clientName} (${candidate.service}) automatically booked into ${apt.timeSlot} with ${apt.stylistName}.`,
  });

  return {
    success: true,
    freedSlot: apt.timeSlot,
    date: apt.date,
    recovered: true,
    cancelledClient: apt.clientName,
    recoveredClient: candidate.clientName,
    service: candidate.service,
  };
}
