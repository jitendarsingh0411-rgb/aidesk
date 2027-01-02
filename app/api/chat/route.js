import { supabase } from "../../lib/supabase";

export async function POST(request) {
  try {
    const { message, history = [] } = await request.json();

    if (!message || !message.trim()) {
      return Response.json({ error: "Message खाली है" }, { status: 400 });
    }

    const key = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    if (!key) {
      return Response.json({ error: "API key नहीं मिली" }, { status: 500 });
    }

    const now = new Date().toLocaleString("hi-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "full",
      timeStyle: "short",
    });

    const extra =
      "आज की तारीख और समय: " +
      now +
      " (भारत)। जिस चीज़ की ताज़ा जानकारी तुम्हारे पास नहीं है, जैसे खबर, मौसम या भाव, उस पर अंदाज़ा मत लगाओ। साफ़ कहो: सर, मुझे इसकी ताज़ा जानकारी नहीं है।";

    const { data: memories, error: memoryError } = await supabase
      .from("memories")
      .select("fact, category")
      .order("created_at", { ascending: true });
    if (memoryError) console.error("Memory error:", memoryError.message);

    const memoryText = memories?.length
      ? "सर के बारे में सेव बातें:\n" +
        memories.map((m) => "- [" + m.category + "] " + m.fact).join("\n")
      : "सर के बारे में अभी कोई बात सेव नहीं है।";

    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        model +
        ":generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          contents: [
            ...history.slice(-10).map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [{ text: m.text }],
            })),
            { role: "user", parts: [{ text: message }] },
          ],
          systemInstruction: {
            parts: [
              {
                text: "तुम्हारा नाम राज है। यूज़र को सर कहकर बुलाओ। हिंदी में, आसान भाषा में, छोटे जवाब दो। अगर यूज़र अंग्रेज़ी में पूछे तो अंग्रेज़ी में जवाब दो।",
              },
              { text: extra },
              { text: memoryText },
              {
                text: "अगर सर कोई ऐसी बात बताएँ जो आगे याद रखने लायक हो, जैसे पसंद, आदत या प्रोजेक्ट की जानकारी, तो अपने जवाब के आख़िर में एक नई लाइन में ठीक इस रूप में लिखो: [[SAVE: बात | category]]। category इनमें से एक हो: preference, project, general। सिर्फ़ पक्की, लंबे समय तक काम आने वाली बातें सुझाओ। मज़ाक, एक बार का सवाल, मौसम या आज की छोटी बातें कभी मत सुझाओ। पासवर्ड, key या नंबर कभी सेव के लिए मत सुझाओ। कभी मत कहो कि मैं याद रखूँगा। याद रखने लायक बात हो तो सिर्फ़ जवाब के आख़िर में SAVE टैग लगाओ, उदाहरण: सर कहें मुझे तीखा खाना पसंद है, तो जवाब होगा जी सर, ठीक है। और उसके नीचे नई लाइन में [[SAVE: सर को तीखा खाना पसंद है | preference]]। बाकी काम ऐप करेगा। बात खुद सेव मत करो, सिर्फ़ सुझाओ।",
              },
            ],
          },
        }),
      },
    );

    const data = await res.json();

    if (!res.ok) {
      console.error("Gemini error:", res.status, data.error?.message);

      let message = "सर, कुछ गड़बड़ हो गई। थोड़ी देर बाद फिर कोशिश करें।";

      if (res.status === 429 || res.status === 503) {
        message = "सर, अभी सर्वर पर लोड ज़्यादा है। थोड़ी देर बाद कोशिश करें।";
      } else if (res.status === 404) {
        message =
          "सर, मॉडल का नाम सही नहीं है। .env.local में GEMINI_MODEL जाँचें।";
      } else if (res.status === 400 || res.status === 403) {
        message = "सर, API key में समस्या है। key जाँचें।";
      }

      return Response.json({ error: message }, { status: 500 });
    }

    const reply =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ||
      "खाली जवाब आया";

    return Response.json({ reply });
  } catch (error) {
    console.error("Chat error:", error);

    const text = String(error?.message || error);
    let message = "सर, कुछ गड़बड़ हो गई। थोड़ी देर बाद फिर कोशिश करें।";

    if (
      text.includes("503") ||
      text.includes("429") ||
      text.includes("high demand")
    ) {
      message = "सर, अभी सर्वर पर लोड ज़्यादा है। थोड़ी देर बाद कोशिश करें।";
    } else if (text.includes("fetch failed") || text.includes("ENOTFOUND")) {
      message = "सर, इंटरनेट कनेक्शन नहीं मिल रहा। नेट चेक करें।";
    }

    return Response.json({ error: message }, { status: 500 });
  }
}
