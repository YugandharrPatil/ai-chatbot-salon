export type SalonService = {
  id: string;
  name: string;
  category: "cut" | "color" | "treatment" | "styling";
  durationMinutes: number;
  priceUsd: number;
  description: string;
};

export type SalonStylist = {
  id: string;
  name: string;
  role: string;
  specialties: string[];
};

export const SALON_SERVICES: SalonService[] = [
  {
    id: "svc_cut_blowout",
    name: "Signature Haircut & Blowout",
    category: "cut",
    durationMinutes: 60,
    priceUsd: 85,
    description:
      "Tailored consultation, precision cut, relaxing wash, and signature blowout.",
  },
  {
    id: "svc_balayage",
    name: "Balayage & Gloss",
    category: "color",
    durationMinutes: 150,
    priceUsd: 220,
    description:
      "Hand-painted dimensional highlights finished with a shine-enhancing toner gloss.",
  },
  {
    id: "svc_highlights",
    name: "Full Highlights",
    category: "color",
    durationMinutes: 120,
    priceUsd: 185,
    description:
      "Full-head foil highlights customized for seamless brightness and tone.",
  },
  {
    id: "svc_root_touchup",
    name: "Single-Process Root Touch-Up",
    category: "color",
    durationMinutes: 75,
    priceUsd: 95,
    description:
      "Seamless root coverage or all-over refresh with bond-protecting color.",
  },
  {
    id: "svc_keratin",
    name: "Keratin Smoothing Treatment",
    category: "treatment",
    durationMinutes: 120,
    priceUsd: 260,
    description:
      "Frizz-eliminating smoothing treatment for up to 12 weeks of silky shine.",
  },
  {
    id: "svc_blowout",
    name: "Luxury Blowout & Styling",
    category: "styling",
    durationMinutes: 45,
    priceUsd: 65,
    description:
      "Volume, bouncy curls, or sleek glass-hair finish for any occasion.",
  },
  {
    id: "svc_updo",
    name: "Bridal / Event Updo",
    category: "styling",
    durationMinutes: 60,
    priceUsd: 110,
    description:
      "Editorial or romantic pinned updo crafted to last all day and night.",
  },
  {
    id: "svc_scalp_spa",
    name: "Deep Conditioning & Scalp Spa",
    category: "treatment",
    durationMinutes: 30,
    priceUsd: 45,
    description:
      "Detoxifying scalp massage paired with a restorative moisture mask.",
  },
];

export const SALON_STYLISTS: SalonStylist[] = [
  {
    id: "sty_elena",
    name: "Elena Rossi",
    role: "Creative Director & Master Colorist",
    specialties: ["Balayage & Gloss", "Color Correction", "Signature Haircut"],
  },
  {
    id: "sty_marcus",
    name: "Marcus Vance",
    role: "Senior Stylist & Texture Specialist",
    specialties: [
      "Keratin Smoothing Treatment",
      "Curly & Textured Cuts",
      "Luxury Blowout & Styling",
    ],
  },
  {
    id: "sty_sora",
    name: "Sora Takahashi",
    role: "Bridal & Editorial Stylist",
    specialties: [
      "Bridal / Event Updo",
      "Full Highlights",
      "Deep Conditioning & Scalp Spa",
    ],
  },
];

export const SALON_HOURS =
  "Tuesday through Friday: 9:00 AM – 7:00 PM. Saturday: 9:00 AM – 6:00 PM. Sunday: 10:00 AM – 4:00 PM. Closed Mondays.";

export const SALON_LOCATION = {
  address: "240 Mercer Street, Suite 2B, SoHo, New York, NY 10012",
  amenities:
    "Complimentary espresso & matcha bar, plus 2-hour validated parking at Mercer Garage.",
};

export const SALON_POLICIES = {
  newClientOffer:
    "New clients receive $20 off their first haircut or color service, or a complimentary Deep Conditioning & Scalp Spa add-on.",
  cancellation:
    "We kindly ask for 24 hours notice for cancellations or reschedules. Last-minute openings are automatically offered to our VIP waitlist.",
};

export const ALL_SALON_SLOTS = [
  "09:00 AM",
  "10:30 AM",
  "12:00 PM",
  "01:30 PM",
  "03:00 PM",
  "04:30 PM",
  "06:00 PM",
];

export const SALON_TIME_SLOTS = ALL_SALON_SLOTS;

export const SALON_INFO = {
  hours: SALON_HOURS,
  address: SALON_LOCATION.address,
  parking: SALON_LOCATION.amenities,
  policies: `${SALON_POLICIES.newClientOffer} ${SALON_POLICIES.cancellation}`,
};
