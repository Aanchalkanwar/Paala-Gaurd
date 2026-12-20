import { Loader2, Pause, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/services/api";

interface VoicePlayerProps {
  /** Audio file URL returned by the backend, when it already exists. */
  audioUrl?: string | undefined;
  /** Alert text. Sent to POST /voice/speak when there is no audio URL yet. */
  text: string;
  label?: string;
}

/**
 * Plays the farmer voice alert. Live mode plays the audio URL from the backend; demo mode has
 * no backend audio, so it reads the sample text with the browser's built-in voice and says so.
 */
export function VoicePlayer({ audioUrl, text, label = "Listen to Farmer Alert" }: VoicePlayerProps) {
  const { language } = useAuth();
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setState("idle");
  };

  useEffect(() => stop, []);

  async function play() {
    if (state !== "idle") return stop();
    try {
      setState("loading");
      const url = audioUrl ?? (await api.voice.speak(text, language));
      if (url) {
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setState("idle");
        audio.onerror = () => {
          setState("idle");
          toast.error("The voice alert could not be played.");
        };
        await audio.play();
        setState("playing");
        return;
      }
      if (!api.isDemo) throw new Error("The backend did not return an audio file.");
      if (!("speechSynthesis" in window)) throw new Error("This browser cannot play the demo voice preview.");
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-IN"; // sample alert text is written in English
      utterance.rate = 0.95;
      utterance.onend = () => setState("idle");
      utterance.onerror = () => setState("idle");
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      setState("playing");
    } catch (error) {
      setState("idle");
      toast.error(error instanceof Error ? error.message : "The voice alert could not be played.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <Button onClick={play} className="h-11 rounded-full px-5" aria-pressed={state === "playing"}>
        {state === "loading" ? <Loader2 className="animate-spin" /> : state === "playing" ? <Pause /> : <Volume2 />}
        {state === "playing" ? "Stop" : label}
      </Button>
      {api.isDemo && !audioUrl && (
        <span className="text-xs text-muted-foreground">Demo preview using your browser's voice</span>
      )}
    </div>
  );
}
