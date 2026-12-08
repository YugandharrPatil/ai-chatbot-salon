import { desc, eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { db } from "@/db";
import { appointments, recoveryAuditLogs, waitlist } from "@/db/schema";
import { env } from "@/lib/env";
import {
  SALON_HOURS,
  SALON_LOCATION,
  SALON_POLICIES,
  SALON_SERVICES,
  SALON_STYLISTS,
} from "@/lib/salon-catalog";
import {
  handleBookAppointment,
  handleCheckAvailability,
  handleGetSalonInfo,
  handleJoinWaitlist,
  handleProcessCancellation,
} from "@/lib/vapi/handlers";
import { vapiWebhookSchema } from "@/lib/vapi/schema";

export const app = new Elysia({ prefix: "/api" })
  .get("/health", () => ({
    status: "ok",
    service: "salon-ai-chatbot",
    salon: env.SALON_NAME,
  }))

  .get("/vapi/config", () => ({
    publicKey: env.NEXT_PUBLIC_VAPI_PUBLIC_KEY,
    assistantId: env.NEXT_PUBLIC_VAPI_ASSISTANT_ID,
    salonName: env.SALON_NAME,
  }))

  .get("/salon/catalog", () => ({
    salonName: env.SALON_NAME,
    services: SALON_SERVICES,
    stylists: SALON_STYLISTS,
    hours: SALON_HOURS,
    location: SALON_LOCATION,
    policies: SALON_POLICIES,
  }))

  .get("/appointments", async () => {
    const allAppointments = await db
      .select()
      .from(appointments)
      .orderBy(appointments.timeSlot);
    return { appointments: allAppointments };
  })

  .get("/waitlist", async () => {
    const allWaitlist = await db
      .select()
      .from(waitlist)
      .orderBy(waitlist.createdAt);
    return { waitlist: allWaitlist };
  })

  .get("/audit-logs", async () => {
    const logs = await db
      .select()
      .from(recoveryAuditLogs)
      .orderBy(desc(recoveryAuditLogs.timestamp))
      .limit(20);
    return { logs };
  })

  .post(
    "/simulate/cancel-and-recover",
    async ({ body, set }) => {
      const { appointmentId } = body as { appointmentId?: string };
      if (!appointmentId) {
        set.status = 400;
        return { error: "appointmentId is required" };
      }

      const result = await handleProcessCancellation(appointmentId);
      return result;
    },
    {
      body: t.Object({
        appointmentId: t.String(),
      }),
    },
  )

  .post("/simulate/reset", async () => {
    const today = new Date().toISOString().split("T")[0];
    await db.delete(appointments);
    await db.delete(waitlist);
    await db.delete(recoveryAuditLogs);

    await db.insert(appointments).values([
      {
        id: "apt_0900",
        clientName: "Chloe Bennett",
        clientPhone: "+1 (555) 234-8901",
        isNewClient: false,
        service: "Signature Haircut & Blowout",
        stylistName: "Elena Rossi",
        date: today,
        timeSlot: "09:00 AM",
        status: "confirmed",
        notes: "Prefers soft face-framing layers.",
      },
      {
        id: "apt_1030",
        clientName: "Maya Lin",
        clientPhone: "+1 (555) 345-6789",
        isNewClient: true,
        service: "Keratin Smoothing Treatment",
        stylistName: "Marcus Vance",
        date: today,
        timeSlot: "10:30 AM",
        status: "confirmed",
        notes: "New client — $20 off welcome perk applied.",
      },
      {
        id: "apt_target_2pm",
        clientName: "Sophia Alvarez",
        clientPhone: "+1 (555) 876-5432",
        isNewClient: false,
        service: "Balayage & Gloss",
        stylistName: "Elena Rossi",
        date: today,
        timeSlot: "02:00 PM",
        status: "confirmed",
        notes: "Warm honey caramel toner.",
      },
      {
        id: "apt_0330",
        clientName: "Aria Patel",
        clientPhone: "+1 (555) 432-1098",
        isNewClient: false,
        service: "Bridal / Event Updo",
        stylistName: "Sora Takahashi",
        date: today,
        timeSlot: "03:30 PM",
        status: "confirmed",
        notes: "Evening gala updo.",
      },
    ]);

    await db.insert(waitlist).values([
      {
        id: "wait_01",
        clientName: "Olivia Harper",
        clientPhone: "+1 (555) 678-1234",
        preferredDate: today,
        preferredTimeSlot: "02:00 PM",
        service: "Balayage & Gloss",
        stylistPreference: "Elena Rossi",
        status: "waiting",
      },
      {
        id: "wait_02",
        clientName: "Nadia Kim",
        clientPhone: "+1 (555) 987-6543",
        preferredDate: today,
        preferredTimeSlot: "02:00 PM",
        service: "Luxury Blowout & Styling",
        stylistPreference: "Any Stylist",
        status: "waiting",
      },
      {
        id: "wait_03",
        clientName: "Hannah Brooks",
        clientPhone: "+1 (555) 456-7890",
        preferredDate: today,
        preferredTimeSlot: "any",
        service: "Single-Process Root Touch-Up",
        stylistPreference: "Elena Rossi",
        status: "waiting",
      },
    ]);

    return {
      success: true,
      message: "Demo salon schedule and waitlist reset!",
    };
  })

  .post("/vapi/webhook", async ({ body, request, set }) => {
    if (env.VAPI_WEBHOOK_SECRET) {
      const secret = request.headers.get("x-vapi-secret");
      if (secret !== env.VAPI_WEBHOOK_SECRET) {
        set.status = 401;
        return { error: "Unauthorized Vapi webhook" };
      }
    }

    try {
      const parseResult = vapiWebhookSchema.safeParse(body);
      if (!parseResult.success) {
        set.status = 400;
        return {
          error: "Invalid Vapi webhook payload",
          details: parseResult.error.format(),
        };
      }

      const { message } = parseResult.data;
      console.log(`[Vapi Webhook] Received event: ${message.type}`);

      if (message.type === "tool-calls" && Array.isArray(message.toolCalls)) {
        const results = [];
        const callerPhoneFallback = message.call?.customer?.number;

        for (const toolCall of message.toolCalls) {
          const toolName = toolCall.function.name;
          const toolArgs = toolCall.function.arguments;
          console.log(`[Vapi Tool Call] Executing: ${toolName}`);

          if (toolName === "check_availability") {
            const res = await handleCheckAvailability(toolArgs);
            results.push({ toolCallId: toolCall.id, result: res });
          } else if (toolName === "book_appointment") {
            const res = await handleBookAppointment(
              toolArgs,
              message.call?.id,
              callerPhoneFallback,
            );
            results.push({ toolCallId: toolCall.id, result: res });
          } else if (toolName === "join_waitlist") {
            const res = await handleJoinWaitlist(toolArgs, callerPhoneFallback);
            results.push({ toolCallId: toolCall.id, result: res });
          } else if (toolName === "get_salon_info") {
            const res = await handleGetSalonInfo(toolArgs);
            results.push({ toolCallId: toolCall.id, result: res });
          }
        }

        return { results };
      }

      if (message.type === "end-of-call-report") {
        const callId = message.call?.id;
        if (callId) {
          const summary =
            message.summary || message.transcript || "Call completed";
          console.log(
            `[Vapi End-of-Call] CallId: ${callId}, Summary: ${summary}`,
          );
          await db
            .update(appointments)
            .set({ notes: summary })
            .where(eq(appointments.vapiCallId, callId));
        }
        return { success: true };
      }

      return { received: true };
    } catch (err) {
      console.error("[Vapi Webhook] Server error:", err);
      set.status = 500;
      return {
        error: err instanceof Error ? err.message : "Internal server error",
      };
    }
  });

export type App = typeof app;
