import { NextResponse, type NextRequest } from "next/server";
import { resolveRequestId } from "@/lib/request-id";

const rootDomain = process.env.INVITATION_ROOT_DOMAIN || "davetiye.shineqr.com";
// Retired static paths would otherwise resolve to the dynamic organization page.
const retiredAdminPaths = new Set(["/admin/products", "/admin/design-center", "/admin/development-operations"]);

export function proxy(request: NextRequest) {
  const requestId = resolveRequestId(
    request.headers.get("x-shineqr-request-id"),
    () => crypto.randomUUID(),
  );
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-shineqr-request-id", requestId);
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").split(":")[0].toLowerCase();
  let response: NextResponse;
  if (retiredAdminPaths.has(request.nextUrl.pathname.replace(/\/$/, "")))
    response = new NextResponse("Sayfa bulunamadı.", { status: 404 });
  else if (request.nextUrl.pathname !== "/" || !host.endsWith(`.${rootDomain}`))
    response = NextResponse.next({ request: { headers: requestHeaders } });
  else {
  const subdomain = host.slice(0, -(rootDomain.length + 1));
    if (!subdomain || subdomain.includes(".") || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain))
      response = NextResponse.next({ request: { headers: requestHeaders } });
    else {
      const url = request.nextUrl.clone();
      url.pathname = `/invitation/${subdomain}`;
      response = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }
  }
  response.headers.set("x-shineqr-request-id", requestId);
  return response;
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};
