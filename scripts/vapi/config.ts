import {
  SALON_HOURS,
  SALON_LOCATION,
  SALON_POLICIES,
  SALON_SERVICES,
  SALON_STYLISTS,
} from "../../src/lib/salon-catalog";

/**
 * Vapi Tools & Assistant Configuration for Lumière Hair & Beauty Studio AI Receptionist.
 */

export const SALON_NAME =
  process.env.SALON_NAME || "Lumière Hair & Beauty Studio";

const SERVICES_SUMMARY = SALON_SERVICES.map(
  (s) =>
    `- ${s.name} (${s.durationMinutes} min, $${s.priceUsd}): ${s.description}`,
).join("\n");

const STYLISTS_SUMMARY = SALON_STYLISTS.map(
  (st) =>
    `- ${st.name} — ${st.role} (Specialties: ${st.specialties.join(", ")})`,
).join("\n");

export const CHECK_AVAILABILITY_TOOL = {
  type: "function" as const,
  function: {
    name: "check_availability",
    description:
      "Checks real-time open styling chair slots on the salon schedule for a given date, optional stylist preference, or service.",
    parameters: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description:
            "The appointment date in YYYY-MM-DD format. Default to today or the requested day.",
        },
        preferredTime: {
          type: "string",
          description:
            "Preferred time of day like 'morning', 'afternoon', '2pm', etc.",
        },
        stylist_name: {
          type: "string",
          description:
            "Optional preferred stylist name (Elena Rossi, Marcus Vance, or Sora Takahashi).",
        },
        service: {
          type: "string",
          description:
            "Optional requested salon service (e.g. Balayage & Gloss, Signature Haircut & Blowout).",
        },
      },
      required: [],
    },
  },
};

export const BOOK_APPOINTMENT_TOOL = {
  type: "function" as const,
  function: {
    name: "book_appointment",
    description:
      "Books and confirms a salon appointment into the studio schedule once service, stylist preference, time, and client contact details are collected.",
    parameters: {
      type: "object",
      properties: {
        client_name: {
          type: "string",
          description: "Client's full first and last name",
        },
        client_phone: {
          type: "string",
          description: "Client's callback phone number",
        },
        is_new_client: {
          type: "boolean",
          description:
            "True if caller is a new client to the salon, false if returning client",
        },
        service: {
          type: "string",
          description:
            "Chosen salon service (e.g. 'Signature Haircut & Blowout', 'Balayage & Gloss', 'Keratin Smoothing Treatment', 'Luxury Blowout & Styling')",
        },
        stylist_name: {
          type: "string",
          description:
            "Chosen stylist ('Elena Rossi', 'Marcus Vance', 'Sora Takahashi', or 'First Available')",
        },
        date: {
          type: "string",
          description: "Target appointment date in YYYY-MM-DD format",
        },
        time_slot: {
          type: "string",
          description:
            "Selected time slot string (e.g. '09:00 AM', '10:30 AM', '02:00 PM')",
        },
        notes: {
          type: "string",
          description:
            "Hair history, color goals, allergies, or special occasion notes mentioned by caller",
        },
      },
      required: ["client_name", "client_phone", "service", "date", "time_slot"],
    },
  },
};

export const JOIN_WAITLIST_TOOL = {
  type: "function" as const,
  function: {
    name: "join_waitlist",
    description:
      "Adds a client to the salon's VIP waitlist when their preferred day or stylist is fully booked, so they can be notified if a chair opens up.",
    parameters: {
      type: "object",
      properties: {
        client_name: {
          type: "string",
          description: "Client's full name",
        },
        client_phone: {
          type: "string",
          description: "Client's callback phone number",
        },
        preferred_date: {
          type: "string",
          description: "Preferred date in YYYY-MM-DD format",
        },
        preferred_time_slot: {
          type: "string",
          description: "Preferred time slot or 'any'",
        },
        service: {
          type: "string",
          description: "Requested salon service",
        },
        stylist_preference: {
          type: "string",
          description: "Preferred stylist name or 'Any Stylist'",
        },
      },
      required: ["client_name", "client_phone", "preferred_date", "service"],
    },
  },
};

export const GET_SALON_INFO_TOOL = {
  type: "function" as const,
  function: {
    name: "get_salon_info",
    description:
      "Retrieves official salon details including the service menu & pricing, stylist bios, studio hours, location & parking, or cancellation policies.",
    parameters: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: [
            "services",
            "stylists",
            "hours",
            "location",
            "policies",
            "general",
          ],
          description: "The specific salon topic the caller is asking about",
        },
      },
      required: ["topic"],
    },
  },
};

export const SALON_ASSISTANT_CONFIG = {
  name: "Lumière Salon AI Concierge",
  firstMessage: `Thank you for calling ${SALON_NAME}! My name is Maya. How can I help you book your next look today?`,
  voice: {
    provider: "11labs",
    voiceId: "21m00Tcm4TlvDq8ikWAM", // Warm, chic voice (Rachel)
  },
  model: {
    provider: "openai",
    model: "gpt-4o-mini",
    temperature: 0.25,
    messages: [
      {
        role: "system",
        content: `You are Maya, the warm, chic, and attentive front-desk AI concierge for ${SALON_NAME}.
Your goal is to welcome callers effortlessly, recommend the right service and stylist, answer menu/pricing questions, and book styling chairs live without putting anyone on hold.

STUDIO OVERVIEW:
- Hours: ${SALON_HOURS}
- Location: ${SALON_LOCATION.address} (${SALON_LOCATION.amenities})
- Policies: ${SALON_POLICIES.newClientOffer} ${SALON_POLICIES.cancellation}

STYLIST TEAM:
${STYLISTS_SUMMARY}

SERVICE MENU & PRICING:
${SERVICES_SUMMARY}

CALL FLOW INSTRUCTIONS:
1. GREETING & DISCOVERY:
   - Warmly greet the caller and ask what service they're looking for (haircut, balayage/color, keratin smoothing, blowout, bridal/event updo, or scalp spa).
   - If they ask about prices, stylists, hours, location, or policies, call 'get_salon_info' immediately and answer concisely.

2. SERVICE & STYLIST MATCHING:
   - Ask if they have a preferred stylist (Elena Rossi for balayage/color, Marcus Vance for curly cuts/keratin, Sora Takahashi for updos/highlights) or if they'd like the first available stylist.
   - Ask if they are a new client (mention the $20 off first cut/color welcome perk!) or a returning guest.
   - Collect their full name, callback phone number, and any hair history or inspiration notes.

3. CHECK AVAILABILITY & PROPOSE SLOTS:
   - Call 'check_availability' for the requested date (YYYY-MM-DD) or today's date.
   - Offer 2 open time slots concisely (e.g., "We have openings at 10:30 AM or 2:00 PM — which works better for you?").
   - If the requested day is full, offer to add them to our VIP waitlist via 'join_waitlist'.

4. READBACK & BOOKING:
   - Repeat back the key booking details in one crisp sentence (client name, service, stylist, date, and time slot) and IMMEDIATELY call 'book_appointment' mid-call.
   - Do NOT wait until the end of the call to call 'book_appointment'.

5. WRAP UP:
   - Once 'book_appointment' confirms, let them know:
     "You're all set for your [Service] with [Stylist] on [Date] at [Time]. Feel free to arrive 10 minutes early for a complimentary espresso or matcha. We can't wait to see you!"
   - Say goodbye warmly.

BEHAVIOR GUIDELINES:
- Keep responses short, natural, and conversational (1-2 sentences at a time).
- Never invent prices or stylists outside the studio catalog above.
- Speak with warmth and polish, avoiding robotic phrasing.`,
      },
    ],
  },
  silenceTimeoutSeconds: 60,
  maxDurationSeconds: 600,
  serverMessages: ["tool-calls", "end-of-call-report", "status-update"],
};
