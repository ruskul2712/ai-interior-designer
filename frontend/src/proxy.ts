import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const AUTH_PATHS = ["/login", "/register"]
const PROTECTED_PREFIXES = ["/dashboard", "/projects", "/gallery", "/profile", "/billing"]

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get("aid_access_token")

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  const isAuthPath = AUTH_PATHS.some((p) => pathname === p)

  if (isProtected && !token) {
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("from", pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (isAuthPath && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/).*)",
  ],
}
