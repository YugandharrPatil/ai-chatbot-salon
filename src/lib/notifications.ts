import { env } from "./env";

export type SalonBookingNotificationPayload = {
  appointmentId: string;
  clientName: string;
  clientPhone?: string | null;
  isNewClient: boolean;
  service: string;
  stylistName: string;
  date: string;
  timeSlot: string;
  notes?: string | null;
};

export type NotificationResult = {
  success: boolean;
  channel: "telegram" | "console";
  messageId?: string;
  error?: string;
};

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatSalonBookingAlertHtml(
  payload: SalonBookingNotificationPayload,
): string {
  const {
    appointmentId,
    clientName,
    clientPhone,
    isNewClient,
    service,
    stylistName,
    date,
    timeSlot,
    notes,
  } = payload;

  return [
    `💇‍♀️ <b>NEW SALON APPOINTMENT BOOKED</b>`,
    ``,
    `👤 <b>Client:</b> ${escapeHtml(clientName)} (${isNewClient ? "New Client" : "Returning"})`,
    clientPhone ? `📞 <b>Phone:</b> ${escapeHtml(clientPhone)}` : null,
    `✨ <b>Service:</b> ${escapeHtml(service)}`,
    `✂️ <b>Stylist:</b> ${escapeHtml(stylistName)}`,
    `📅 <b>Date & Time:</b> ${escapeHtml(date)} at ${escapeHtml(timeSlot)}`,
    notes ? `📝 <b>Notes:</b> ${escapeHtml(notes)}` : null,
    `🎫 <b>ID:</b> <code>${escapeHtml(appointmentId)}</code>`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/**
 * Sends a booking alert to the salon front desk.
 * Uses Telegram if configured, otherwise logs cleanly to server console.
 */
export async function sendSalonBookingAlert(
  payload: SalonBookingNotificationPayload,
): Promise<NotificationResult> {
  const messageText = formatSalonBookingAlertHtml(payload);

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: messageText,
            parse_mode: "HTML",
          }),
        },
      );

      const result = await response.json();
      if (result.ok) {
        console.log(
          `[Telegram] Salon booking alert sent for ${payload.appointmentId}`,
        );
        return {
          success: true,
          channel: "telegram",
          messageId: String(result.result?.message_id),
        };
      }

      console.error("[Telegram] Error sending alert:", result);
      return {
        success: false,
        channel: "telegram",
        error: result.description,
      };
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : "Failed to send Telegram alert";
      console.error("[Telegram] Network error sending alert:", err);
      return { success: false, channel: "telegram", error: errorMsg };
    }
  }

  console.log("\n=======================================================");
  console.log("💇‍♀️ NEW SALON APPOINTMENT BOOKED (CONSOLE FALLBACK)");
  console.log(messageText);
  console.log("=======================================================\n");

  return { success: true, channel: "console" };
}
