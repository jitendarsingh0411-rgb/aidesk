import { NextRequest, NextResponse } from "next/server";

export function proxy(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  const auth = req.headers.get("authorization");

  if (password && auth?.startsWith("Basic ")) {
    const decoded = atob(auth.slice(6));
    const entered = decoded.slice(decoded.indexOf(":") + 1);
    if (entered === password) return NextResponse.next();
  }

  return new NextResponse("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="AI Desk"' },
  });
}
