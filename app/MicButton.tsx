"use client";
import { useEffect, useRef, useState } from "react";

type ResultEvent = {
  results: { [i: number]: { [j: number]: { transcript: string } } };
};
type ErrorEvent = { error: string };
type Rec = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: ResultEvent) => void) | null;
  onerror: ((e: ErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecCtor = new () => Rec;

export default function MicButton({
  onText,
  autoStart = 0,
}: {
  onText: (t: string) => void;
  autoStart?: number;
}) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState("");
  const recRef = useRef<Rec | null>(null);

  function start() {
    const w = window as unknown as {
      SpeechRecognition?: RecCtor;
      webkitSpeechRecognition?: RecCtor;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      alert("सर, इस ब्राउज़र में बोलकर लिखना नहीं चलता।");
      return;
    }

    // पुराना माइक पूरी तरह बंद करें
    if (recRef.current) {
      const old = recRef.current;
      recRef.current = null;
      old.onresult = null;
      old.onerror = null;
      old.onend = null;
      old.abort();
    }

    const rec = new SR();
    rec.lang = "hi-IN";
    rec.interimResults = false;
    rec.onresult = (e) => onText(e.results[0][0].transcript);
    rec.onerror = (e) => setProblem(e.error);
    rec.onend = () => {
      if (recRef.current === rec) {
        recRef.current = null;
        setListening(false);
      }
    };

    setProblem("");
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
      setProblem("start-failed");
    }
  }

  function toggle() {
    if (recRef.current) {
      recRef.current.stop();
      return;
    }
    window.speechSynthesis.cancel();
    start();
  }

  useEffect(() => {
    if (autoStart <= 0) return;
    const t = setTimeout(() => start(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  return (
    <button
      onClick={toggle}
      className={`rounded px-4 py-3 ${listening ? "bg-red-600" : "bg-slate-700"}`}
    >
      {" "}
      {listening ? "■ सुन रहा हूँ..." : problem ? `🎤 ${problem}` : "🎤"}
    </button>
  );
}
