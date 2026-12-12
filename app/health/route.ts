import { ready, database } from "../db";
export async function GET() {
  const ok =
    ready &&
    !(await (await database()).from("categories").select("name").limit(1))
      .error;
  return Response.json({ ok }, { status: ok ? 200 : 503 });
}
