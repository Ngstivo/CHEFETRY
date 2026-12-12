import { cookies } from "next/headers";
import { database, origin, ready } from "../db";

export async function GET(req: Request) {
  const jar = await cookies();
  const studio = jar.get("auth_destination")?.value === "studio";
  const code = new URL(req.url).searchParams.get("code");
  if (code && ready) {
    const { error } = await (
      await database()
    ).auth.exchangeCodeForSession(code);
    if (!error) {
      jar.set("auth_destination", "", { path: "/auth", maxAge: 0 });
      return Response.redirect(
        origin + (studio ? "/?view=studio" : "/?view=account"),
      );
    }
  }
  return Response.redirect(
    origin +
      (studio ? "/?view=studio" : "/?view=login") +
      "&notice=confirmation",
  );
}
