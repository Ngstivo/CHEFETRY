import Link from "next/link";
import { submit } from "./actions";
import { money } from "./pricing";
import type { database } from "./db";
const field = (name: string, label: string, type = "text", value?: string) => (
  <label>
    {label}
    {type === "area" ? (
      <textarea required name={name} defaultValue={value} />
    ) : (
      <input
        type={type}
        required={type !== "checkbox"}
        name={name}
        defaultValue={value}
      />
    )}
  </label>
);
const select = (name: string, label: string, items: string[]) => (
  <label>
    {label}
    <select name={name}>
      {items.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  </label>
);
export async function Workspace({
  db,
  uid,
  view,
}: {
  db: Awaited<ReturnType<typeof database>>;
  uid: string;
  view: string;
}) {
  const admin = !!(await db.from("admins").select().eq("id", uid).maybeSingle())
    .data;
  const studio = view === "studio",
    staff = view === "staff",
    control = view === "admin" && admin;
  const r = (
    await db.from("restaurants").select().eq("owner", uid).maybeSingle()
  ).data;
  function form(
    op: string,
    label: string,
    target?: string,
    children?: React.ReactNode,
  ) {
    return (
      <form action={submit} className={children ? "" : "inline"}>
        <input type="hidden" name="view" value={view} />
        <input type="hidden" name="target" value={target || ""} />
        {children}
        <button name="op" value={op}>
          {label}
        </button>
      </form>
    );
  }
  const nav = (
    <>
      <div className="flex flex-wrap gap-4">
        <Link href="/?view=account">My account</Link>
        <Link href="/?view=studio">Restaurant</Link>
        <Link href="/?view=staff">Staff</Link>
        {admin && <Link href="/?view=admin">Administration</Link>}
        {form("logout", "Sign out")}
      </div>
      <p>Account ID · {uid}</p>
    </>
  );
  if (staff)
    return (
      <>
        {nav}
        <h1>My assignments</h1>
        {(await db.from("assignments").select().order("starts")).data?.map(
          (a) => (
            <article key={a.id}>
              <h3>
                {a.starts} · {a.guests} guests
              </h3>
              <p>{a.address}</p>
              <p>{a.menu}</p>
              <strong>Allergies · {a.allergies || "None specified"}</strong>
              <p>{a.diet}</p>
              {a.state === "confirmed"
                ? form("prepare", "Begin preparation", a.id)
                : a.state === "preparation"
                  ? form("start", "Start service", a.id)
                  : a.state}
            </article>
          ),
        )}
      </>
    );
  if (studio && !r)
    return (
      <>
        {nav}
        <h1>Apply as a restaurant</h1>
        {form(
          "apply",
          "Submit for review",
          undefined,
          <>
            {field("name", "Trading name")}
            {field("city", "Service city in Poland")}
            {field("cuisine", "Cuisine")}
            {field("description", "Public description", "area")}
            {field("chef", "Public chef name")}
            {field("bio", "Public chef biography", "area")}
            {field(
              "business",
              "Private · legal name, address, representative, contact, tax and registration details, insurance and food business information",
              "area",
            )}
          </>,
        )}
      </>
    );
  const cfg = (await db.from("settings").select().single()).data;
  const cats =
    (await db.from("categories").select().order("position")).data || [];
  const profile = (
    await db.from("profiles").select().eq("id", uid).maybeSingle()
  ).data;
  let query = db
    .from("bookings")
    .select()
    .order("created", { ascending: false });
  if (studio) query = query.eq("restaurant", r.id);
  else if (!control) query = query.eq("customer", uid);
  const bookings = (await query).data || [];
  const thread =
    (await db.from("messages").select().order("created")).data || [];
  return (
    <>
      {nav}
      {control ? (
        <>
          <h1>Administration</h1>
          {form(
            "commission",
            "Update future bookings",
            undefined,
            <>
              {field("bps", "Commission in basis points", "number", cfg?.bps)}
              <label>
                <input
                  name="include"
                  type="checkbox"
                  defaultChecked={cfg?.include_extras}
                />
                Include extras
              </label>
            </>,
          )}
          {form(
            "category",
            "Save category",
            undefined,
            <>
              {field("name", "New or existing category")}
              {field("position", "Order", "number")}
              {field("enabled", "Enabled", "checkbox")}
            </>,
          )}
          <h2>Applications</h2>
          {(await db.from("restaurants").select()).data?.map((x) => (
            <article key={x.id}>
              {x.name} · {x.status}
              <p>{x.business}</p>
              {form(
                "verify",
                "Save decision",
                x.id,
                select("status", "Decision", [
                  "under review",
                  "approved",
                  "rejected",
                  "suspended",
                  "additional information required",
                ]),
              )}
            </article>
          ))}
          <details>
            <summary>Moderate reviews</summary>
            {(await db.from("reviews").select()).data?.map((x) => (
              <article key={x.booking}>
                {x.body}
                {form("moderate", x.visible ? "Hide" : "Publish", x.booking)}
              </article>
            ))}
          </details>
          <details>
            <summary>Data requests</summary>
            {(
              await db.from("profiles").select().neq("request", "None")
            ).data?.map((x) => (
              <p key={x.id}>
                {x.id} · {x.request}
              </p>
            ))}
          </details>
          <details>
            <summary>Audit log</summary>
            {(
              await db
                .from("events")
                .select()
                .order("created", { ascending: false })
            ).data?.map((x) => (
              <p key={x.id}>
                {x.created} · {x.actor} · {x.action} · {x.subject} ·{" "}
                {JSON.stringify(x.detail)}
              </p>
            ))}
          </details>
        </>
      ) : studio ? (
        <>
          <h1>
            {r.name} · {r.status}
          </h1>
          {r.status === "submitted" && (
            <p role="status">
              Application received. Your restaurant will stay private while we
              review it. Sign in here to check its status.
            </p>
          )}
          {r.status === "approved" && (
            <>
              <p>
                Commission on new bookings · {cfg?.bps} basis points on menu and
                custom offers {cfg?.include_extras ? "including" : "excluding"}{" "}
                optional extras.
              </p>
              {form("connect", "Set up Stripe sandbox payouts")}
              <details>
                <summary>Create an experience</summary>
                {form(
                  "publish",
                  "Publish",
                  undefined,
                  <>
                    {field("title", "Experience")}
                    {select(
                      "category",
                      "Category",
                      cats.map((x) => x.name),
                    )}
                    {field(
                      "menu",
                      "Menu, ingredients, allergens and inclusions",
                      "area",
                    )}
                    {field("policy", "Cancellation terms", "area")}
                    {field("capacity", "Maximum guests", "number")}
                    {field("price", "Menu price")}
                    {select("currency", "Currency", ["PLN", "EUR"])}
                    {field("per", "Per guest", "checkbox")}
                    {field("instant", "Instant booking", "checkbox")}
                    <label>
                      Optional services · one per line, name | price
                      <textarea
                        name="extras"
                        placeholder="Table setup | 50.00"
                      />
                    </label>
                  </>,
                )}
              </details>
              {(
                await db.from("experiences").select().eq("restaurant", r.id)
              ).data?.map((e) => (
                <article key={e.id}>
                  <h3>{e.title}</h3>
                  {form("toggle", e.published ? "Unpublish" : "Publish", e.id)}
                  <details>
                    <summary>Add availability</summary>
                    {form(
                      "slot",
                      "Open slot",
                      e.id,
                      <>
                        {field(
                          "starts",
                          "Start in Warsaw time",
                          "datetime-local",
                        )}
                        {field(
                          "duration",
                          "Reserved minutes including travel and buffers",
                          "number",
                        )}
                      </>,
                    )}
                  </details>
                </article>
              ))}
            </>
          )}
        </>
      ) : (
        <>
          <h1>My account</h1>
          <details>
            <summary>Contact and preferences</summary>
            {form(
              "profile",
              "Save",
              undefined,
              <>
                {field("name", "Name", "text", profile?.name)}
                {field("phone", "Phone", "tel", profile?.phone)}
                {field(
                  "preferences",
                  "Preferences",
                  "text",
                  profile?.preferences,
                )}
                {select("request", "Privacy request", [
                  "None",
                  "Export",
                  "Delete",
                ])}
              </>,
            )}
            {form(
              "password",
              "Change password",
              undefined,
              field("password", "New password", "password"),
            )}
          </details>
          <details>
            <summary>Favourites</summary>
            {(
              await db.from("favourites").select().eq("customer", uid)
            ).data?.map((x) => (
              <Link
                href={"/?view=experience&id=" + x.experience}
                key={x.experience}
              >
                Saved experience · {x.experience.slice(0, 8)}
              </Link>
            ))}
          </details>
        </>
      )}
      <h2>Bookings · {bookings.length}</h2>
      {bookings.map((b) => (
        <article key={b.id}>
          <small>{b.state}</small>
          <h3>
            {b.terms.title} · {money(b.amount, b.currency)}
          </h3>
          <p>
            {b.terms.starts} · {b.id} · {b.guests} guests · {b.address}
          </p>
          <strong>Allergies · {b.allergies || "None specified"}</strong>
          <p>{b.diet}</p>
          <p>{b.terms.menu}</p>
          {b.terms.extras.map(
            (x: { label: string; price: number }, i: number) =>
              b.terms.selected.includes(String(i + 1)) && (
                <p key={i}>
                  {x.label} · {money(x.price, b.currency)}
                </p>
              ),
          )}
          <p>{b.terms.policy}</p>
          <p>
            {b.terms.offer} {b.state === "quoted" && " · expires " + b.expires}
          </p>
          {control &&
            b.state === "completed" &&
            form("transfer", "Transfer net proceeds · sandbox", b.id)}
          {control &&
            b.state === "cancellation requested" &&
            form(
              "refund",
              "Approve cancellation and refund · sandbox",
              b.id,
              field("price", "Refund in " + b.currency),
            )}
          {!control && (
            <>
              {["requested", "quoted"].includes(b.state) &&
                (studio
                  ? form(
                      "quote",
                      "Send replacement quote",
                      b.id,
                      <>
                        {field(
                          "offer",
                          "Full offer including services",
                          "area",
                        )}
                        {field("price", "New total in " + b.currency)}
                      </>,
                    )
                  : b.state === "quoted" &&
                    form(
                      "accept",
                      "Accept quote",
                      b.id,
                      <>
                        <input type="hidden" name="amount" value={b.amount} />
                        <input
                          type="hidden"
                          name="offer"
                          value={b.terms.offer}
                        />
                      </>,
                    ))}
              {["requested", "quoted", "awaiting payment"].includes(b.state) &&
                form("decline", "Cancel booking", b.id)}
              {!studio &&
                ["awaiting payment", "processing"].includes(b.state) &&
                form("pay", "Pay with Stripe · test mode", b.id)}
              {["confirmed", "preparation"].includes(b.state) &&
                form("cancel", "Request cancellation", b.id)}
              {studio && b.state === "confirmed" && (
                <>
                  {form(
                    "assign",
                    "Assign",
                    b.id,
                    field("staff", "Staff account ID"),
                  )}
                  {form("prepare", "Begin preparation", b.id)}
                </>
              )}
              {studio &&
                b.state === "preparation" &&
                form("start", "Start service", b.id)}
              {studio &&
                b.state === "in progress" &&
                form("complete", "Complete service", b.id)}
              {!studio &&
                b.state === "completed" &&
                form(
                  "review",
                  "Submit review",
                  b.id,
                  <>
                    {select("rating", "Rating", ["5", "4", "3", "2", "1"])}
                    {field("body", "Review", "area")}
                  </>,
                )}
              {thread
                .filter((m) => m.booking === b.id)
                .map((m) => (
                  <p key={m.id}>
                    {m.author === uid ? "You" : "Partner"} · {m.created}
                    <br />
                    {m.body}
                  </p>
                ))}
              {form("message", "Send", b.id, field("body", "Message"))}
            </>
          )}
        </article>
      ))}
      {(studio || control) && (
        <>
          <h2>Ledger</h2>
          {(
            await db
              .from("ledger")
              .select()
              .order("created", { ascending: false })
          ).data
            ?.filter((x) => bookings.some((b) => b.id === x.booking))
            .map((x) => (
              <p key={x.id}>
                {x.booking} · {x.kind} · {money(x.amount, x.currency)} ·{" "}
                {x.created}
              </p>
            ))}
        </>
      )}
    </>
  );
}
