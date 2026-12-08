"use client";

import Vapi from "@vapi-ai/web";
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type TranscriptEntry = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type VapiMessageEvent = {
  type?: string;
  role?: "user" | "assistant";
  transcriptType?: "partial" | "final";
  transcript?: string;
  toolCalls?: Array<{ function?: { name?: string } }>;
  functionCall?: { name?: string };
};

export function WebCallButton() {
  const publicKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
  const assistantId = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;
  const isConfigured = Boolean(publicKey && assistantId);

  const [callStatus, setCallStatus] = useState<
    "idle" | "loading" | "connected"
  >("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [booked, setBooked] = useState(false);
  const vapiRef = useRef<Vapi | null>(null);

  useEffect(() => {
    if (!publicKey) return;

    const vapi = new Vapi(publicKey);
    vapiRef.current = vapi;

    vapi.on("call-start", () => {
      setCallStatus("connected");
      setIsSpeaking(false);
      setErrorMessage(null);
      setTranscript([]);
      setBooked(false);
    });

    vapi.on("call-end", () => {
      setCallStatus("idle");
      setIsSpeaking(false);
      setIsMuted(false);
    });

    vapi.on("speech-start", () => {
      setIsSpeaking(true);
    });

    vapi.on("speech-end", () => {
      setIsSpeaking(false);
    });

    vapi.on("message", (msg: VapiMessageEvent) => {
      if (
        msg.type === "transcript" &&
        msg.transcriptType === "final" &&
        msg.transcript &&
        (msg.role === "user" || msg.role === "assistant")
      ) {
        const role = msg.role;
        const text = msg.transcript;
        setTranscript((prev) => [
          ...prev.slice(-7),
          { id: `${Date.now()}-${prev.length}`, role, text },
        ]);
      }

      if (
        (msg.type === "tool-calls" &&
          msg.toolCalls?.some(
            (tc) => tc.function?.name === "book_appointment",
          )) ||
        (msg.type === "function-call" &&
          msg.functionCall?.name === "book_appointment")
      ) {
        setBooked(true);
      }
    });

    vapi.on("error", (error: unknown) => {
      console.error("[Vapi Web Call Error]:", error);
      const message =
        error instanceof Error
          ? error.message
          : typeof error === "object" &&
              error !== null &&
              "message" in error &&
              typeof (error as { message: unknown }).message === "string"
            ? (error as { message: string }).message
            : "Voice call encountered an unexpected error.";
      setErrorMessage(message);
      setCallStatus("idle");
    });

    return () => {
      try {
        vapi.stop();
      } catch {
        // cleanup ignore
      }
    };
  }, [publicKey]);

  const toggleCall = async () => {
    if (!isConfigured || !vapiRef.current || !assistantId) {
      setErrorMessage(
        "Web calls are unavailable: missing Vapi public key or assistant ID.",
      );
      return;
    }

    if (callStatus === "connected" || callStatus === "loading") {
      setCallStatus("loading");
      vapiRef.current.stop();
      return;
    }

    try {
      setErrorMessage(null);
      setCallStatus("loading");

      const webhookUrl = `${window.location.origin}/api/vapi/webhook`;

      await vapiRef.current.start(assistantId, {
        server: {
          url: webhookUrl,
          timeoutSeconds: 20,
        },
      });
    } catch (err) {
      console.error("Failed to start web call:", err);
      const message =
        err instanceof Error
          ? err.message
          : "Could not start microphone call. Check browser permissions.";
      setErrorMessage(message);
      setCallStatus("idle");
    }
  };

  const toggleMute = () => {
    if (!vapiRef.current || callStatus !== "connected") return;
    const nextMute = !isMuted;
    vapiRef.current.setMuted(nextMute);
    setIsMuted(nextMute);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {callStatus === "connected" ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="destructive"
            size="lg"
            onClick={toggleCall}
            className="h-12 px-6 text-base font-semibold"
          >
            <PhoneOff className="h-5 w-5" />
            End Web Call
          </Button>

          <Button
            type="button"
            variant={isMuted ? "destructive" : "secondary"}
            size="icon-lg"
            onClick={toggleMute}
            title={isMuted ? "Unmute mic" : "Mute mic"}
            aria-label={isMuted ? "Unmute mic" : "Mute mic"}
            className="h-12 w-12"
          >
            {isMuted ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </Button>

          {isSpeaking && (
            <Badge
              variant="secondary"
              className="h-8 gap-1.5 px-3 font-mono text-xs animate-pulse"
            >
              <Radio className="h-3.5 w-3.5 text-primary" />
              Maya Speaking
            </Badge>
          )}
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={toggleCall}
          disabled={!isConfigured || callStatus === "loading"}
          className="w-full h-12 px-6 text-base font-semibold"
        >
          <Radio
            className={`h-5 w-5 text-primary ${
              callStatus === "loading" ? "animate-spin" : ""
            }`}
          />
          {!isConfigured
            ? "Web Call Unavailable"
            : callStatus === "loading"
              ? "Connecting Web Call..."
              : "Start Web Call (Browser)"}
        </Button>
      )}

      {!isConfigured && (
        <p className="text-xs text-muted-foreground">
          Set <code>NEXT_PUBLIC_VAPI_PUBLIC_KEY</code> and{" "}
          <code>NEXT_PUBLIC_VAPI_ASSISTANT_ID</code> to enable browser calls.
        </p>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive text-left w-full"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {(booked || transcript.length > 0) && (
        <Card className="w-full text-left bg-card/60">
          <CardContent className="p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Live Call Feed
              </span>
              {booked && (
                <Badge variant="default" className="gap-1 text-xs">
                  <CheckCircle2 className="h-3 w-3" />
                  Appointment Booked
                </Badge>
              )}
            </div>
            {transcript.length > 0 && (
              <div className="space-y-1 max-h-36 overflow-y-auto text-xs">
                {transcript.map((entry) => (
                  <p key={entry.id} className="leading-relaxed">
                    <span className="font-semibold text-foreground">
                      {entry.role === "assistant" ? "Maya: " : "You: "}
                    </span>
                    <span className="text-muted-foreground">{entry.text}</span>
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
