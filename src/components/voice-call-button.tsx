"use client";

import Vapi from "@vapi-ai/web";
import { Mic, MicOff, PhoneCall, PhoneOff, Radio } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function SalonVoiceCallButton() {
  const [callStatus, setCallStatus] = useState<
    "idle" | "loading" | "connected"
  >("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [assistantId, setAssistantId] = useState<string | null>(null);
  const vapiRef = useRef<Vapi | null>(null);

  useEffect(() => {
    const envKey = process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY;
    const envAssistant = process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;

    function initVapi(key: string) {
      const vapi = new Vapi(key);
      vapiRef.current = vapi;

      vapi.on("call-start", () => {
        setCallStatus("connected");
        setIsSpeaking(false);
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

      vapi.on("error", (error) => {
        console.error("[Vapi Voice Call Error]:", error);
        setCallStatus("idle");
      });
    }

    if (envKey) {
      setPublicKey(envKey);
      setAssistantId(envAssistant || null);
      initVapi(envKey);
    } else {
      fetch("/api/vapi/config")
        .then((res) => res.json())
        .then((data) => {
          if (data.publicKey) {
            setPublicKey(data.publicKey);
            setAssistantId(data.assistantId);
            initVapi(data.publicKey);
          }
        })
        .catch((err) => console.warn("Could not fetch vapi config", err));
    }

    return () => {
      try {
        vapiRef.current?.stop();
      } catch {
        // cleanup
      }
    };
  }, []);

  const toggleCall = async () => {
    if (!vapiRef.current) return;

    if (callStatus === "connected" || callStatus === "loading") {
      setCallStatus("loading");
      vapiRef.current.stop();
      return;
    }

    try {
      setCallStatus("loading");
      const targetAssistantId =
        assistantId || process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID;

      const webhookUrl = `${window.location.origin}/api/vapi/webhook`;

      if (targetAssistantId) {
        await vapiRef.current.start(targetAssistantId, {
          server: {
            url: webhookUrl,
            timeoutSeconds: 20,
          },
        });
      } else {
        console.warn(
          "NEXT_PUBLIC_VAPI_ASSISTANT_ID not configured yet. Run 'pnpm vapi:sync' after setting up .env.",
        );
        setCallStatus("idle");
      }
    } catch (err) {
      console.error("Failed to start voice call:", err);
      setCallStatus("idle");
    }
  };

  const toggleMute = () => {
    if (!vapiRef.current || callStatus !== "connected") return;
    const nextMute = !isMuted;
    vapiRef.current.setMuted(nextMute);
    setIsMuted(nextMute);
  };

  if (callStatus === "connected") {
    return (
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={toggleCall}
          className="gap-1.5"
        >
          <PhoneOff className="h-4 w-4" />
          End Call
        </Button>
        <Button
          type="button"
          variant={isMuted ? "destructive" : "secondary"}
          size="icon-sm"
          onClick={toggleMute}
          title={isMuted ? "Unmute" : "Mute"}
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </Button>
        {isSpeaking && (
          <Badge variant="secondary" className="gap-1 text-xs animate-pulse">
            <Radio className="h-3 w-3 text-primary" />
            Maya Speaking
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Button
      type="button"
      size="sm"
      onClick={toggleCall}
      disabled={!publicKey || !assistantId || callStatus === "loading"}
      className="gap-1.5"
    >
      <PhoneCall className="h-4 w-4" />
      {callStatus === "loading" ? "Connecting..." : "Test Maya Live"}
    </Button>
  );
}
