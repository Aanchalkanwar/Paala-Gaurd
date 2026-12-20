import { Loader2, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/services/api";

/**
 * Records a farmer's spoken reply. Connected: the audio goes to POST /voice/listen and the
 * returned text is shown. Demo mode: the recording only plays back here, with no transcript.
 */
export function VoiceReply() {
  const { language } = useAuth();
  const [state, setState] = useState<"idle" | "recording" | "processing">("idle");
  const [audioUrl, setAudioUrl] = useState<string>();
  const [transcript, setTranscript] = useState<string>();
  const recorder = useRef<MediaRecorder | null>(null);
  const urlRef = useRef<string | undefined>(undefined);

  useEffect(
    () => () => {
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("This browser cannot record audio.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error("Microphone access was not allowed.");
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      void finish(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
    };
    recorder.current = rec;
    setTranscript(undefined);
    rec.start();
    setState("recording");
  }

  async function finish(audio: Blob) {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = URL.createObjectURL(audio);
    setAudioUrl(urlRef.current);
    if (api.isDemo) {
      setState("idle");
      return;
    }
    setState("processing");
    try {
      setTranscript(await api.voice.listen(audio, language));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The voice message could not be transcribed.");
    } finally {
      setState("idle");
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-dashed border-border p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-forest-deep">Farmer voice reply</p>
          <p className="text-sm text-muted-foreground">Record what the farmer says about the crop this morning.</p>
        </div>
        {state === "recording" ? (
          <Button variant="destructive" className="h-11 shrink-0 rounded-full px-5" onClick={() => recorder.current?.stop()}>
            <Square /> Stop recording
          </Button>
        ) : (
          <Button variant="outline" className="h-11 shrink-0 rounded-full px-5" onClick={start} disabled={state === "processing"}>
            {state === "processing" ? <Loader2 className="animate-spin" /> : <Mic />} Record voice reply
          </Button>
        )}
      </div>
      {state === "recording" && <p className="text-sm font-medium text-danger-ink" role="status">Recording… speak now.</p>}
      {audioUrl && state !== "recording" && (
        <div className="space-y-2" role="status">
          <audio controls src={audioUrl} className="w-full" aria-label="Recorded voice reply" />
          {api.isDemo ? (
            <p className="text-xs text-muted-foreground">Demo mode: the recording stays in this browser. It is turned into text once the backend is connected.</p>
          ) : state === "processing" ? (
            <p className="text-sm text-muted-foreground">Turning the recording into text…</p>
          ) : (
            transcript !== undefined && (
              <p className="text-sm"><span className="font-semibold text-forest-deep">Heard: </span>{transcript || "No speech was recognised."}</p>
            )
          )}
        </div>
      )}
    </div>
  );
}
