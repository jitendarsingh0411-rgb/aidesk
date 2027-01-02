import { supabase } from "../../lib/supabase";

const USER = "jitendar";

export async function GET() {
  const { data, error } = await supabase
    .from("chats")
    .select("*")
    .eq("user_id", USER)
    .order("created_at", { ascending: false });
  if (error) {
    return Response.json({ ok: false, error: error.message });
  }
  return Response.json({ ok: true, chats: data });
}

export async function POST(req) {
  const { id, title, messages } = await req.json();
  if (id) {
    const { error } = await supabase
      .from("chats")
      .update({ title, messages })
      .eq("id", id)
      .eq("user_id", USER);
    if (error) {
      return Response.json({ ok: false, error: error.message });
    }
    return Response.json({ ok: true, id });
  }
  const { data, error } = await supabase
    .from("chats")
    .insert({ title, messages, user_id: USER })
    .select();
  if (error) {
    return Response.json({ ok: false, error: error.message });
  }
  return Response.json({ ok: true, id: data[0].id });
}
