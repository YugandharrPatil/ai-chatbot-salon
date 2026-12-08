import { cn } from "cn";
import {
  CalendarCheck,
  Clock,
  LayoutList,
  PhoneCall,
  Scissors,
  Sparkles,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WebCallButton } from "@/components/web-call-button";

export default function Home() {
  const telnyxNumber = process.env.TELNYX_PHONE_NUMBER || "+1 (800) 555-GLOW";
  const salonName = process.env.SALON_NAME || "Lumière Hair & Beauty Studio";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-primary/20">
      {/* Top Banner */}
      <header className="border-b border-border/40 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Scissors className="h-5 w-5 text-primary" />
          </div>
          <span className="font-bold tracking-tight text-lg">{salonName}</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "gap-1.5",
            )}
          >
            <LayoutList className="h-4 w-4" />
            <span className="hidden sm:inline">Schedule Dashboard</span>
          </Link>
          <Badge
            variant="outline"
            className="gap-1.5 px-3 py-1 font-mono text-xs"
          >
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            Voice AI Live 24/7
          </Badge>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 sm:py-24 max-w-4xl mx-auto text-center">
        <Badge
          variant="secondary"
          className="gap-1.5 px-3 py-1 text-xs sm:text-sm font-medium mb-6 h-auto"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <span>Zero Missed Calls. Instant Chair Booking.</span>
        </Badge>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-3xl leading-[1.1] mb-6">
          Never lose another{" "}
          <span className="text-primary underline decoration-primary/40 underline-offset-8">
            salon client
          </span>{" "}
          to voicemail.
        </h1>

        <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mb-10 leading-relaxed">
          When a client calls for a balayage, haircut, or blowout while your
          stylists are with guests, Maya answers immediately, recommends the
          right stylist, and books open chairs live.
        </p>

        {/* 2 CTA Buttons: Telephony Phone Call & Web Call */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md mb-14">
          <a
            href={`tel:${telnyxNumber.replace(/[^0-9+]/g, "")}`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "w-full sm:w-auto flex-1 h-12 px-6 text-base font-semibold",
            )}
          >
            <PhoneCall className="h-5 w-5" />
            Call {telnyxNumber}
          </a>

          <div className="w-full sm:w-auto flex-1">
            <WebCallButton />
          </div>
        </div>

        {/* How It Works Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full text-left">
          <Card className="bg-card/40">
            <CardHeader>
              <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center text-primary mb-2">
                <Clock className="h-4 w-4" />
              </div>
              <CardTitle>1. Zero-Hold Pickup</CardTitle>
              <CardDescription>
                Answers every inbound salon call in under 2 seconds, sharing
                service pricing, hours, and studio policies naturally.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="bg-card/40">
            <CardHeader>
              <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center text-primary mb-2">
                <UserCheck className="h-4 w-4" />
              </div>
              <CardTitle>2. Service &amp; Stylist Match</CardTitle>
              <CardDescription>
                Matches clients with Elena, Marcus, or Sora based on hair goals,
                collects contact info, and applies new-client perks.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="bg-card/40">
            <CardHeader>
              <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center text-primary mb-2">
                <CalendarCheck className="h-4 w-4" />
              </div>
              <CardTitle>3. Live Chair Booking</CardTitle>
              <CardDescription>
                Checks real-time chair availability, confirms the booking
                mid-call, and fills cancellations from the VIP waitlist.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 py-6 text-center text-xs text-muted-foreground">
        <div className="max-w-6xl mx-auto px-6">
          <p>
            © 2026 {salonName}. AI Salon Concierge &amp; Live Chair Booking.
          </p>
        </div>
      </footer>
    </div>
  );
}
