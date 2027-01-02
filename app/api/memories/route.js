import { supabase } from "../../lib/supabase";

export async function GET() {
  const { data, error } = await supabase
    .from("memories")
    .select("id, fact, category")
    .order("created_at", { ascending: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ memories: data });
}

export async function POST(req) {
  const { fact, category } = await req.json();
  if (!fact) return Response.json({ error: "fact missing" }, { status: 400 });
  const { data: old } = await supabase
    .from("memories")
    .select("id")
    .eq("fact", fact)
    .limit(1);
  if (old?.length) return Response.json({ ok: true, duplicate: true });
  const { error } = await supabase
    .from("memories")
    .insert({ fact, category: category || "general" });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
