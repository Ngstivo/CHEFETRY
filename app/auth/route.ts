import { database, origin } from "../db";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (
    code &&
    !(await (await database()).auth.exchangeCodeForSession(code)).error
  )
    return Response.redirect(origin + "/?view=account");
  return Response.redirect(origin + "/?view=login&notice=failed");
}
