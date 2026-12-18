import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next({ request });

  let carry: { name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] }[] = [];
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(batch) {
        carry = batch;
        for (const { name, value } of batch) request.cookies.set(name, value);
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const finish = (response: NextResponse) => {
    for (const { name, value, options } of carry) response.cookies.set(name, value, options);
    return response;
  };

  const path = request.nextUrl.pathname;
  if (path.startsWith("/admin")) return finish(NextResponse.next({ request }));

  const { data, error } = await supabase.from("site_gate").select("closed").eq("id", 1).maybeSingle();
  const closed = Boolean(error) || !data || data.closed === true;
  if (path === "/closed") {
    if (!closed || user) return finish(NextResponse.redirect(new URL("/", request.url)));
    return finish(NextResponse.next({ request }));
  }
  if (!closed || user) return finish(NextResponse.next({ request }));
  if (path.startsWith("/api")) {
    return finish(NextResponse.json({ error: "The gallery is not open yet." }, { status: 403 }));
  }
  const rewrite = request.nextUrl.clone();
  rewrite.pathname = "/closed";
  rewrite.search = "";
  return finish(NextResponse.rewrite(rewrite, { request }));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|txt|xml|woff2?)$).*)"],
};
