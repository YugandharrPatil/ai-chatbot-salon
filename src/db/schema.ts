import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const appointments = sqliteTable("appointments", {
  id: text("id").primaryKey(), // e.g. apt_xxx
  clientName: text("client_name").notNull(),
  clientPhone: text("client_phone").notNull(),
  isNewClient: integer("is_new_client", { mode: "boolean" })
    .default(false)
    .notNull(),
  service: text("service").notNull(), // e.g. 'Balayage & Gloss', 'Signature Haircut & Blowout'
  stylistName: text("stylist_name").default("Any Available").notNull(),
  date: text("date").notNull(), // 'YYYY-MM-DD'
  timeSlot: text("time_slot").notNull(), // '09:00 AM', '03:00 PM', etc.
  status: text("status", {
    enum: ["confirmed", "cancelled", "rescheduled", "completed"],
  })
    .default("confirmed")
    .notNull(),
  vapiCallId: text("vapi_call_id"),
  notes: text("notes"),
  recoveredByWaitlistId: text("recovered_by_waitlist_id"),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`).notNull(),
});

export const waitlist = sqliteTable("waitlist", {
  id: text("id").primaryKey(), // e.g. wait_xxx
  clientName: text("client_name").notNull(),
  clientPhone: text("client_phone").notNull(),
  preferredDate: text("preferred_date").notNull(), // 'YYYY-MM-DD'
  preferredTimeSlot: text("preferred_time_slot").notNull(), // '03:00 PM' or 'any'
  service: text("service").notNull(),
  stylistPreference: text("stylist_preference").default("Any Available"),
  status: text("status", {
    enum: ["waiting", "offered", "claimed", "expired"],
  })
    .default("waiting")
    .notNull(),
  offeredAt: text("offered_at"),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`).notNull(),
});

export const recoveryAuditLogs = sqliteTable("recovery_audit_logs", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id").notNull(),
  originalClient: text("original_client").notNull(),
  slot: text("slot").notNull(),
  date: text("date").notNull(),
  action: text("action").notNull(), // 'cancellation_detected', 'waitlist_offered', 'slot_recovered'
  message: text("message").notNull(),
  timestamp: text("timestamp").default(sql`(CURRENT_TIMESTAMP)`).notNull(),
});
