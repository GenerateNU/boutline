import { NextResponse, type NextRequest } from "next/server";

type ResponseCookieArgs = Parameters<NextResponse["cookies"]["set"]>;

// requestHeaders is shared by every step, so one step's additions (an auth
// header, a trace ID) are all forwarded together once the chain finishes.
export interface ProxyContext {
  request: NextRequest;
  requestHeaders: Headers;
  // Set on whichever response ends the chain, so a step can add a cookie without
  // ending it.
  responseCookies: ResponseCookieArgs[];
}

// A step returns a response to end the chain (a redirect, a rewrite, an
// error) or nothing to hand the request to the next step.
export type ProxyStep = (
  context: ProxyContext,
) => NextResponse | undefined | Promise<NextResponse | undefined>;

export function chainProxySteps(...steps: ProxyStep[]) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const context: ProxyContext = { request, requestHeaders: new Headers(request.headers), responseCookies: [] };
    const finish = (response: NextResponse) => {
      for (const cookie of context.responseCookies) {
        response.cookies.set(...cookie);
      }
      return response;
    };

    for (const step of steps) {
      const response = await step(context);
      if (response) {
        return finish(response);
      }
    }

    return finish(NextResponse.next({ request: { headers: context.requestHeaders } }));
  };
}
