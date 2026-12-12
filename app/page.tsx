import { Overture } from "./overture";
import Link from "next/link";
import { cookies } from "next/headers";
import { Globe2, UserRound, ConciergeBell, Menu } from "lucide-react";
import { submit } from "./actions";
import { database, ready } from "./db";
import { Home, Guide } from "./home";
import { Workspace } from "./workspace";
import { Booking } from "./booking";
import { money } from "./pricing";
type Params = Promise<Record<string, string>>;
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Params;
}) {
  const { view } = await searchParams;
  return {
    robots: {
      index: !view || ["experience", "restaurant", "explore"].includes(view),
    },
  };
}
export default async function Page({ searchParams }: { searchParams: Params }) {
  const q = await searchParams,
    pl = (await cookies()).get("lang")?.value === "pl";
  const db = ready ? await database() : null,
    user = db ? (await db.auth.getUser()).data.user : null;
  const t = (a: string, b: string) => (pl ? b : a);
  const links = (
    <>
      <Link href="/?view=explore">{t("Restaurants", "Restauracje")}</Link>
      <Link href="/#how">{t("How it works", "Jak to działa")}</Link>
      <Link href="/?view=studio">
        {t("For restaurants", "Dla restauracji")}
      </Link>
    </>
  );
  const account = (
    <>
      <form action={submit}>
        <input type="hidden" name="op" value="language" />
        <button
          className="plain"
          name="lang"
          value={pl ? "en" : "pl"}
          aria-label="Switch language"
        >
          <Globe2 size={18} />
          {pl ? "PL" : "EN"}
        </button>
      </form>
      <Link className="btn" href="/?view=account">
        <UserRound size={17} />
        {user ? t("Account", "Konto") : t("Sign in", "Zaloguj się")}
      </Link>
    </>
  );
  const view = q.view;
  const cats = db
    ? (
        await db
          .from("categories")
          .select()
          .eq("enabled", true)
          .order("position")
      ).data || []
    : [];
  async function content() {
    if (view === "legal")
      return (
        <>
          <h1>Terms and privacy</h1>
          <p>
            Draft pending professional review. Closed testing only. Use
            synthetic data. Do not enter real dietary, contact or business
            information.
          </p>
        </>
      );
    if (view === "explore") {
      let query = db?.from("listings").select();
      for (const key of ["city", "chef", "name", "cuisine", "menu"] as const)
        if (q[key])
          query = query?.ilike(key, "%" + String(q[key]).slice(0, 100) + "%");
      if (q.category) query = query?.eq("category", q.category);
      if (q.instant) query = query?.eq("instant", true);
      if (q.guests) query = query?.gte("capacity", Number(q.guests));
      if (q.date && /^\d{4}-\d\d-\d\d$/.test(q.date)) {
        const next = new Date(Date.parse(q.date) + 86400000);
        if (Number.isFinite(next.valueOf())) {
          const ids = await db
            ?.from("openings")
            .select("experience")
            .gte("starts", q.date + " 00:00 Europe/Warsaw")
            .lt(
              "starts",
              next.toISOString().slice(0, 10) + " 00:00 Europe/Warsaw",
            );
          query = query?.in("id", ids?.data?.map((s) => s.experience) || []);
        }
      }
      const offset = Math.max(0, Number.parseInt(q.offset) || 0);
      const results = await query
        ?.order("currency")
        .order("price", { ascending: q.sort !== "high" })
        .order("id")
        .range(offset, offset + 12);
      return (
        <>
          <h1>{t("Choose a restaurant", "Wybierz restaurację")}</h1>
          <form>
            <input type="hidden" name="view" value="explore" />
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                "city",
                "date",
                "guests",
                "chef",
                "name",
                "cuisine",
                "menu",
              ].map((k) => (
                <label key={k} className="capitalize">
                  {k === "name" ? "Restaurant" : k}
                  <input
                    name={k}
                    type={
                      k === "date" ? "date" : k === "guests" ? "number" : "text"
                    }
                    defaultValue={q[k]}
                  />
                </label>
              ))}
              <label>
                Occasion
                <select name="category" defaultValue={q.category}>
                  <option value="">All</option>
                  {cats.map((c) => (
                    <option key={c.name}>{c.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Price by currency
                <select name="sort" defaultValue={q.sort}>
                  <option value="low">Low first</option>
                  <option value="high">High first</option>
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  name="instant"
                  defaultChecked={!!q.instant}
                />
                Instant booking
              </label>
            </div>
            <button>{t("Search", "Szukaj")}</button>
          </form>
          {!results || results.error ? (
            "Catalogue unavailable. Please try again later."
          ) : !results.data.length ? (
            t(
              "No matching restaurants. Try another date or city.",
              "Nie znaleziono restauracji. Zmień datę lub miasto.",
            )
          ) : (
            <div className="cards">
              {Array.from(
                new Map(
                  results.data.slice(0, 12).map((e) => [e.restaurant, e]),
                ).values(),
              ).map((r) => (
                <article key={r.restaurant}>
                  <small>
                    {r.city} · {r.cuisine}
                  </small>
                  <h3>
                    <Link href={"/?view=restaurant&id=" + r.restaurant}>
                      {r.name}
                    </Link>
                  </h3>
                  {results.data
                    .slice(0, 12)
                    .filter((e) => e.restaurant === r.restaurant)
                    .map((e) => (
                      <p key={e.id}>
                        {e.title} · {money(e.price, e.currency)}{" "}
                        {e.per_guest
                          ? t("per guest", "za osobę")
                          : t("fixed", "za całość")}
                      </p>
                    ))}
                  <Link href={"/?view=restaurant&id=" + r.restaurant}>
                    {t(
                      "View restaurant and menus",
                      "Zobacz restaurację i menu",
                    )}
                  </Link>
                </article>
              ))}
            </div>
          )}
          {results?.data && results.data.length > 12 && (
            <Link
              href={
                "/?" +
                new URLSearchParams({ ...q, offset: String(offset + 12) })
              }
            >
              Next page
            </Link>
          )}
        </>
      );
    }
    if (view === "restaurant") {
      const r = (await db?.from("directory").select().eq("id", q.id).single())
        ?.data;
      return r ? (
        <>
          <h1>{r.name}</h1>
          <p>
            {r.city} · {r.cuisine}
          </p>
          <p>{r.description}</p>
          <h3>{t("Meet the team", "Poznaj zespół")}</h3>
          <p>{r.chef}</p>
          <p>{r.bio}</p>
          <h3>{t("Choose a menu", "Wybierz menu")}</h3>
          <p>
            {t(
              "The restaurant assigns a chef from its team for your booking.",
              "Restauracja wyznaczy do Twojej rezerwacji kucharza ze swojego zespołu.",
            )}
          </p>
          {(
            await db?.from("listings").select().eq("restaurant", r.id)
          )?.data?.map((e) => (
            <Link key={e.id} href={"/?view=experience&id=" + e.id}>
              {e.title} · {money(e.price, e.currency)}{" "}
              {e.per_guest
                ? t("per guest", "za osobę")
                : t("fixed", "za całość")}
            </Link>
          ))}
        </>
      ) : (
        "Restaurant unavailable"
      );
    }
    if (view === "experience") {
      const e = (await db?.from("listings").select().eq("id", q.id).single())
        ?.data;
      if (!e) return "Experience unavailable";
      const slots =
        (
          await db
            ?.from("openings")
            .select()
            .eq("experience", e.id)
            .order("starts")
        )?.data || [];
      return (
        <>
          <h1>{e.title}</h1>
          <Link href={"/?view=restaurant&id=" + e.restaurant}>
            {e.name} · {e.city}
          </Link>
          <p>
            {pl
              ? "Restauracja " +
                e.name +
                " wyśle kucharza ze swojego zespołu pod wskazany adres."
              : "A chef from " +
                e.name +
                " will prepare this menu at your chosen location."}
          </p>
          <p>{e.menu}</p>
          <p>
            {money(e.price, e.currency)} {e.per_guest ? "per person" : "fixed"}{" "}
            · Up to {e.capacity} guests ·{" "}
            {e.instant ? "Instant booking" : "On request"}
          </p>
          <p>Cancellation terms · {e.policy}</p>
          {user ? (
            <>
              <form action={submit}>
                <input type="hidden" name="target" value={e.id} />
                <button name="op" value="save">
                  Toggle favourite
                </button>
              </form>
              {slots.length ? (
                <Booking
                  price={e.price}
                  per={e.per_guest}
                  currency={e.currency}
                  capacity={e.capacity}
                  instant={e.instant}
                  extras={e.extras}
                  slots={slots.map((s) => ({
                    id: s.id,
                    label: new Date(s.starts).toLocaleString("en-GB", {
                      timeZone: "Europe/Warsaw",
                    }),
                  }))}
                />
              ) : (
                "No open dates"
              )}
            </>
          ) : (
            <Link href="/?view=login">Sign in to book</Link>
          )}
          {(
            await db?.from("feedback").select().eq("experience", e.id)
          )?.data?.map((x, i) => (
            <p key={i}>
              {x.rating}/5 · {x.body}
            </p>
          ))}
        </>
      );
    }
    if (!user || !db)
      return (
        <>
          <h1>
            {view === "studio"
              ? "Restaurant registration"
              : "Welcome to CHEFETRY"}
          </h1>
          {view === "studio" && ready && (
            <p>
              Create an owner account or sign in. After confirming your email,
              complete the restaurant application and submit it for review.
            </p>
          )}
          {!ready ? (
            <p>Account services are awaiting configuration.</p>
          ) : (
            <form action={submit}>
              <input
                name="view"
                type="hidden"
                value={view === "studio" ? "studio" : "account"}
              />
              <label>
                Email
                <input name="email" type="email" required />
              </label>
              <label>
                Password · 10 characters for new accounts
                <input name="password" type="password" />
              </label>
              <button name="op" value="login">
                Sign in
              </button>
              <button name="op" value="signup">
                Create account
              </button>
              <button name="op" value="reset">
                Email password reset link
              </button>
            </form>
          )}
        </>
      );
    return <Workspace db={db} uid={user.id} view={view} />;
  }
  return (
    <>
      <header className={view ? "wrap" : "wrap over"}>
        <Link className="brand" href="/">
          <ConciergeBell size={34} strokeWidth={1.4} />
          CHEFETRY
        </Link>
        <nav>{links}</nav>
        <nav>{account}</nav>
        <details className="mobile">
          <summary aria-label="Menu">
            <Menu />
          </summary>
          <nav>
            {links}
            {account}
          </nav>
        </details>
      </header>
      <main>
        {!view ? (
          <>
            <Home pl={pl} />
            <Guide pl={pl} />
          </>
        ) : (
          <section className="wrap panel blockSection">
            {q.notice && (
              <p role="alert" className="notice">
                {q.notice === "email"
                  ? "Check your inbox. Open the link in this browser to continue."
                  : q.notice === "short"
                    ? "Choose a password with at least 10 characters."
                    : q.notice === "login"
                      ? "Sign-in failed. Check your email and password and make sure you confirmed your email."
                      : q.notice === "signup"
                        ? "Could not create an account. Check your email address and password, or sign in if you already have an account."
                        : q.notice === "confirmation"
                          ? "We could not complete the email link. If you already confirmed your email, sign in below."
                          : q.notice === "reset"
                            ? "Unable to request a reset. Check your email address and try again later."
                            : "Unable to complete that action. Check the details and availability."}
              </p>
            )}
            {await content()}
          </section>
        )}
      </main>
      <footer>
        {!view && <Overture pl={pl} />}
        <strong>CHEFETRY</strong> Where chefs create experiences.
        <Link href="/?view=legal">Terms & privacy</Link>
        <Link href="/?view=staff">Staff</Link>
        <Link href="/?view=studio">Restaurants</Link>
      </footer>
    </>
  );
}
