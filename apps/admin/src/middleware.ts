import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Send legacy admin subdomain traffic to the main web admin UI. */
export function middleware(_request: NextRequest) {
  return NextResponse.redirect("https://commucircle.com/admin");
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
