"use client";

import {
  Activity,
  CalendarCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  Scissors,
  Sparkles,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SalonVoiceCallButton } from "@/components/voice-call-button";

type Appointment = {
  id: string;
  clientName: string;
  clientPhone: string;
  isNewClient: boolean;
  service: string;
  stylistName: string;
  date: string;
  timeSlot: string;
  status: "confirmed" | "cancelled" | "rescheduled" | "completed";
  notes?: string | null;
  recoveredByWaitlistId?: string | null;
};

type WaitlistEntry = {
  id: string;
  clientName: string;
  clientPhone: string;
  preferredDate: string;
  preferredTimeSlot: string;
  service: string;
  stylistPreference: string;
  status: "waiting" | "claimed" | "offered";
};

type AuditLog = {
  id: string;
  appointmentId: string;
  originalClient: string;
  slot: string;
  date: string;
  action: string;
  message: string;
  timestamp: string;
};

export default function SalonDashboardPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [lastRecovery, setLastRecovery] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [aptRes, waitRes, logRes] = await Promise.all([
        fetch("/api/appointments"),
        fetch("/api/waitlist"),
        fetch("/api/audit-logs"),
      ]);

      if (aptRes.ok) {
        const data = await aptRes.json();
        setAppointments(data.appointments || []);
      }
      if (waitRes.ok) {
        const data = await waitRes.json();
        setWaitlist(data.waitlist || []);
      }
      if (logRes.ok) {
        const data = await logRes.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Failed to load salon dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const triggerCancellationSimulation = async () => {
    setIsSimulating(true);
    setLastRecovery(null);

    try {
      const target =
        appointments.find(
          (a) => a.timeSlot === "02:00 PM" && a.status === "confirmed",
        ) || appointments.find((a) => a.status === "confirmed");

      if (!target) {
        setLastRecovery(
          "No active confirmed appointments to cancel. Click 'Reset Schedule' first.",
        );
        setIsSimulating(false);
        return;
      }

      const res = await fetch("/api/simulate/cancel-and-recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId: target.id }),
      });

      const data = await res.json();
      if (data.recovered) {
        setLastRecovery(
          `Recovered: ${data.cancelledClient} cancelled ${data.freedSlot} -> Automatically booked ${data.recoveredClient} (${data.service})!`,
        );
      } else {
        setLastRecovery(data.message || "Cancellation processed.");
      }

      await fetchData();
    } catch (err) {
      console.error("Simulation error:", err);
    } finally {
      setIsSimulating(false);
    }
  };

  const resetDemo = async () => {
    try {
      setIsLoading(true);
      setLastRecovery(null);
      await fetch("/api/simulate/reset", { method: "POST" });
      await fetchData();
    } catch (err) {
      console.error("Reset failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const confirmedCount = appointments.filter(
    (a) => a.status === "confirmed",
  ).length;
  const waitingCount = waitlist.filter((w) => w.status === "waiting").length;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border/40 px-6 py-4 flex flex-wrap items-center justify-between gap-4 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold tracking-tight text-lg"
          >
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Scissors className="h-4 w-4" />
            </div>
            <span>Lumière Salon</span>
          </Link>
          <Badge variant="outline" className="font-mono text-xs">
            Live Concierge Dashboard
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SalonVoiceCallButton />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={triggerCancellationSimulation}
            disabled={isSimulating}
            className="gap-1.5"
          >
            <Zap className="h-4 w-4 text-primary" />
            {isSimulating ? "Recovering..." : "Simulate Cancel & Recover"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetDemo}
            disabled={isLoading}
            className="gap-1.5"
          >
            <RefreshCw className="h-4 w-4" />
            Reset Schedule
          </Button>
          <Link
            href="/"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Home
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8 space-y-6">
        {lastRecovery && (
          <Card className="border-primary/40 bg-primary/5">
            <CardContent className="py-3 px-4 flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-primary shrink-0" />
              <span>{lastRecovery}</span>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <CalendarCheck className="h-4 w-4 text-primary" />
                Confirmed Chairs Today
              </CardDescription>
              <CardTitle className="text-3xl">{confirmedCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-primary" />
                VIP Waitlist Queue
              </CardDescription>
              <CardTitle className="text-3xl">{waitingCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-primary" />
                Recovery Events
              </CardDescription>
              <CardTitle className="text-3xl">{logs.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Today&apos;s Styling Schedule
              </CardTitle>
              <CardDescription>
                Live appointments booked by Maya or recovered from the VIP
                waitlist.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {appointments.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No appointments yet. Start a call with Maya or click
                  &ldquo;Reset Schedule&rdquo;.
                </p>
              ) : (
                appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border p-3.5 bg-card/50"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {apt.timeSlot}
                        </span>
                        <span className="font-semibold">{apt.clientName}</span>
                        {apt.isNewClient && (
                          <Badge variant="secondary" className="text-[10px]">
                            New Client
                          </Badge>
                        )}
                        {apt.recoveredByWaitlistId &&
                          apt.status === "confirmed" && (
                            <Badge variant="default" className="text-[10px]">
                              Waitlist Recovered
                            </Badge>
                          )}
                      </div>
                      <p className="text-sm text-foreground">
                        {apt.service}{" "}
                        <span className="text-muted-foreground">
                          with {apt.stylistName}
                        </span>
                      </p>
                      {apt.notes && (
                        <p className="text-xs text-muted-foreground">
                          {apt.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <Badge
                        variant={
                          apt.status === "confirmed" ? "outline" : "destructive"
                        }
                        className="gap-1 capitalize"
                      >
                        {apt.status === "confirmed" ? (
                          <CheckCircle2 className="h-3 w-3 text-primary" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {apt.status}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-primary" />
                  VIP Waitlist
                </CardTitle>
                <CardDescription>
                  Automatically fills cancelled chairs.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {waitlist.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Waitlist is empty.
                  </p>
                ) : (
                  waitlist.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-md border border-border p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {entry.clientName}
                        </span>
                        <Badge
                          variant={
                            entry.status === "claimed" ? "default" : "secondary"
                          }
                          className="text-[10px] capitalize"
                        >
                          {entry.status}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">
                        {entry.service} • {entry.stylistPreference}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        Prefers: {entry.preferredTimeSlot}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-primary" />
                  Recovery Audit Log
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {logs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Click &ldquo;Simulate Cancel &amp; Recover&rdquo; to see
                    autonomous chair recovery in action.
                  </p>
                ) : (
                  logs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-md border border-border p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="outline" className="text-[10px]">
                          {log.action}
                        </Badge>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {log.slot}
                        </span>
                      </div>
                      <p className="text-muted-foreground leading-relaxed">
                        {log.message}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
