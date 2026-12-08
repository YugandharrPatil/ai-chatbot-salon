import { nanoid } from "nanoid";
import { db } from "../src/db";
import { appointments, recoveryAuditLogs, waitlist } from "../src/db/schema";

async function seed() {
  console.log("Seeding initial mock salon schedule...");

  const today = new Date().toISOString().split("T")[0];

  await db.delete(appointments);
  await db.delete(waitlist);
  await db.delete(recoveryAuditLogs);

  await db.insert(appointments).values([
    {
      id: `apt_${nanoid(8)}`,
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
      id: `apt_${nanoid(8)}`,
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
      notes: "Warm honey caramel toner. Target demo slot for cancellation.",
    },
    {
      id: `apt_${nanoid(8)}`,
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
      id: `wait_${nanoid(8)}`,
      clientName: "Olivia Harper",
      clientPhone: "+1 (555) 678-1234",
      preferredDate: today,
      preferredTimeSlot: "02:00 PM",
      service: "Balayage & Gloss",
      stylistPreference: "Elena Rossi",
      status: "waiting",
    },
    {
      id: `wait_${nanoid(8)}`,
      clientName: "Nadia Kim",
      clientPhone: "+1 (555) 987-6543",
      preferredDate: today,
      preferredTimeSlot: "02:00 PM",
      service: "Luxury Blowout & Styling",
      stylistPreference: "Any Stylist",
      status: "waiting",
    },
    {
      id: `wait_${nanoid(8)}`,
      clientName: "Hannah Brooks",
      clientPhone: "+1 (555) 456-7890",
      preferredDate: today,
      preferredTimeSlot: "any",
      service: "Single-Process Root Touch-Up",
      stylistPreference: "Elena Rossi",
      status: "waiting",
    },
  ]);

  console.log(
    "✅ Seed completed successfully with salon schedule & VIP waitlist!",
  );
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
