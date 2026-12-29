"use client";

import { useState } from "react";

export default function ChatPage() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<{ role: string; text: string }[]>(
    [],
  );

  function sendMessage() {
    if (!message.trim()) return;

    setMessages((prev) => [...prev, { role: "You", text: message }]);

    setMessage("");
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <h1 className="text-3xl font-bold text-blue-400 mb-2">AI Desk Chat</h1>

      <p className="text-slate-400 mb-6">Your Personal AI Assistant</p>

      <div className="max-w-3xl mx-auto">
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 min-h-96 mb-4">
          {messages.length === 0 && (
            <p className="text-slate-400 text-center mt-20">
              Hello! How can I help you today?
            </p>
          )}

          {messages.map((msg, index) => (
            <div key={index} className="mb-4">
              <b className="text-blue-400">{msg.role}</b>
              <p className="mt-1">{msg.text}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
            placeholder="Type your message..."
            className="flex-1 rounded-lg bg-slate-800 border border-slate-600 p-3 text-white"
          />

          <button
            onClick={sendMessage}
            className="bg-blue-600 hover:bg-blue-700 rounded-lg px-6"
          >
            Send
          </button>
        </div>
      </div>
    </main>
  );
}
