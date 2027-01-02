"use client";
import { useEffect, useRef, useState } from "react";
import MicButton from "./MicButton";

type Msg = { role: "user" | "assistant"; text: string };
type Chat = { id: string; title: string; messages: Msg[] };

function makeChat(): Chat {
  return { id: Date.now().toString(), title: "नई चैट", messages: [] };
}
let speakId = 0;

function speak(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const myId = ++speakId;
  const synth = window.speechSynthesis;
  synth.cancel();
  const go = () => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    const v = synth
      .getVoices()
      .find((x) => x.name.includes("मधुर") || x.name.includes("Madhur"));
    if (v) u.voice = v;
    u.onend = () => {
      if (myId === speakId) onEnd?.();
    };
    console.log("speak चला:", v ? v.name : "कोई आवाज़ नहीं मिली");
    synth.speak(u);
  };
  if (synth.getVoices().length) go();
  else
    synth.onvoiceschanged = () => {
      synth.onvoiceschanged = null;
      go();
    };
}
function stopSpeaking() {
  speakId++;
  if (typeof window !== "undefined") window.speechSynthesis.cancel();
}

export default function Home() {
  const pendingRef = useRef<{ fact: string; category: string } | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [micTick, setMicTick] = useState(0);
  const [currentId, setCurrentId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const dbIds = useRef<Record<string, number>>({});
  const saved = useRef<Record<string, string>>({});
  const queue = useRef<Promise<void>>(Promise.resolve());
  const online = useRef(false);

  useEffect(() => {
    async function load() {
      const local: Chat[] = JSON.parse(localStorage.getItem("chats") || "[]");
      let list = local;
      try {
        const res = await fetch("/api/chats");
        const data = await res.json();
        if (data.ok) {
          online.current = true;
          if (data.chats.length) {
            list = data.chats.map(
              (r: { id: number; title: string; messages: Msg[] }) => {
                const c = {
                  id: String(r.id),
                  title: r.title,
                  messages: r.messages,
                };
                dbIds.current[c.id] = r.id;
                saved.current[c.id] = JSON.stringify([c.title, c.messages]);
                return c;
              },
            );
          }
        }
      } catch {
        console.log("Supabase से चैट नहीं आई");
      }
      if (!list.length) list = [makeChat()];
      setChats(list);
      setCurrentId(list[0].id);
      setReady(true);
    }
    load();
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem("chats", JSON.stringify(chats));
    if (loading || !online.current) return;
    [...chats].reverse().forEach((c) => {
      const now = JSON.stringify([c.title, c.messages]);
      if (saved.current[c.id] === now) return;
      if (!c.messages.length && !dbIds.current[c.id]) return;
      saved.current[c.id] = now;
      queue.current = queue.current.then(async () => {
        try {
          const res = await fetch("/api/chats", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: dbIds.current[c.id],
              title: c.title,
              messages: c.messages,
            }),
          });
          const data = await res.json();
          if (data.ok) dbIds.current[c.id] = data.id;
          else console.log("सेव नहीं हुई:", data.error);
        } catch {
          console.log("सेव नहीं हुई");
        }
      });
    });
  }, [chats, ready, loading]);

  const messages = chats.find((c) => c.id === currentId)?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  function addMessage(id: string, msg: Msg) {
    setChats((cs) =>
      cs.map((c) =>
        c.id !== id
          ? c
          : {
              ...c,
              title:
                c.title === "नई चैट" && msg.role === "user"
                  ? msg.text.slice(0, 25)
                  : c.title,
              messages: [...c.messages, msg],
            },
      ),
    );
  }

  function newChat() {
    const c = makeChat();
    setChats((cs) => [c, ...cs]);
    setCurrentId(c.id);
  }

  function clearChat() {
    if (!messages.length) return;
    if (!window.confirm("सर, इस चैट के सारे मैसेज मिटा दूँ?")) return;
    setChats((cs) =>
      cs.map((c) =>
        c.id === currentId ? { ...c, title: "नई चैट", messages: [] } : c,
      ),
    );
  }

  async function send(voiceText?: string) {
    const text = (voiceText ?? input).trim();
    if (!text || loading || !currentId) return;
    const id = currentId;
    const history = messages;
    setInput("");
    addMessage(id, { role: "user", text });
    const pending = pendingRef.current;
    if (pending) {
      const yes = /^(हाँ|हां|हा|जी|ओके|ठीक|सेव|yes|ok)/i.test(text);
      const no = /^(नहीं|नही|ना|मत|no)/i.test(text);
      pendingRef.current = null;
      if (yes || no) {
        let msg = "ठीक है सर, नहीं रखा।";
        if (yes) {
          const r = await fetch("/api/memories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pending),
          });
          msg = r.ok ? "ठीक है सर, याद रख लिया।" : "सर, बात सेव नहीं हुई।";
        }
        addMessage(id, { role: "assistant", text: msg });
        speak(msg, () => setMicTick((n) => n + 1));
        return;
      }
    }
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json();
      const raw: string = data.reply || data.error || "कोई जवाब नहीं मिला";
      const found = raw.match(/\[\[SAVE:([^|\]]+)\|([^\]]+)\]\]/);
      const reply = raw.replace(/\[\[SAVE:[^\]]*\]\]/g, "").trim() || "जी सर।";
      addMessage(id, { role: "assistant", text: reply });

      if (found) {
        pendingRef.current = {
          fact: found[1].trim(),
          category: found[2].trim(),
        };
      }

      speak(
        found ? reply + " सर, यह बात याद रख लूँ? " + found[1].trim() : reply,
        () => setMicTick((n) => n + 1),
      );
    } catch {
      addMessage(id, { role: "assistant", text: "कनेक्शन में समस्या आई" });
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-screen bg-slate-950 text-white">
      <aside className="w-56 border-r border-slate-800 p-3">
        <button
          onClick={newChat}
          className="mb-3 w-full rounded bg-blue-500 p-2"
        >
          + नई चैट
        </button>
        {chats.map((c) => (
          <button
            key={c.id}
            onClick={() => setCurrentId(c.id)}
            className={`mb-1 block w-full truncate rounded p-2 text-left text-sm ${
              c.id === currentId ? "bg-slate-700" : "hover:bg-slate-800"
            }`}
          >
            {c.title}
          </button>
        ))}
      </aside>

      <main className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-800 p-5">
          <div>
            <h1 className="text-2xl font-bold text-blue-400">AI Desk</h1>
            <p className="mt-1 text-sm text-slate-400">
              Your Personal AI Workspace
            </p>
          </div>
          <button
            onClick={clearChat}
            className="rounded border border-slate-600 px-3 py-2 text-sm hover:bg-slate-800"
          >
            Clear Chat
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {messages.length === 0 && !loading && (
            <p className="text-slate-500">नमस्ते सर, मैं राज हूँ। कुछ पूछिए।</p>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={m.role === "user" ? "text-right" : "text-left"}
            >
              <span
                className={`inline-block max-w-[80%] whitespace-pre-wrap rounded-lg p-3 ${
                  m.role === "user" ? "bg-blue-600" : "bg-slate-800"
                }`}
              >
                {m.text}
              </span>
            </div>
          ))}
          {loading && <p className="text-slate-400">Raj सोच रहा है...</p>}
          <div ref={bottomRef} />
        </div>

        <div className="flex gap-2 border-t border-slate-800 p-4">
          <MicButton onText={(t) => send(t)} autoStart={micTick} />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="अपना सवाल लिखिए..."
            className="flex-1 rounded bg-slate-900 p-3 outline-none"
          />
          <button
            onClick={() => send()}
            disabled={loading}
            className="rounded bg-blue-500 px-5 disabled:opacity-50"
          >
            {loading ? "..." : "Send"}
          </button>
          <button onClick={stopSpeaking} className="rounded bg-slate-700 px-4">
            ⏹
          </button>
        </div>
      </main>
    </div>
  );
}
