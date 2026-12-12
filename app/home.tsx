import Link from "next/link";
import Image from "next/image";
import {
  MapPin,
  CalendarDays,
  UsersRound,
  Search,
  ArrowUpRight,
  ArrowRight,
} from "lucide-react";
const names = [
  "Private dining",
  "Tasting menus",
  "Birthdays",
  "Dinner parties",
];
export function Home({ pl }: { pl: boolean }) {
  const t = (a: string, b: string) => (pl ? b : a);
  return (
    <>
      <section className="hero">
        <Image src="/chef.webp" fill priority sizes="100vw" alt="" />
        <div className="wrap">
          <small>
            {t("Private chefs in Poland", "Prywatni kucharze w Polsce")}
          </small>
          <h1>
            {t("Exceptional dining,", "Wyjątkowa kolacja,")}
            <br />
            <em>{t("at your table.", "przy Twoim stole.")}</em>
          </h1>
          <p>
            {t(
              "Book a professional chef to cook for you and your guests in the comfort of your home.",
              "Zaproś profesjonalnego kucharza do domu i ciesz się kolacją z bliskimi.",
            )}
          </p>
          <form className="search" action="/">
            <input type="hidden" name="view" value="explore" />
            <label>
              <MapPin />
              {t("Location", "Lokalizacja")}
              <input
                name="city"
                placeholder={t("Enter your city", "Wpisz miasto")}
              />
            </label>
            <label>
              <CalendarDays />
              {t("Date", "Data")}
              <input
                type="date"
                name="date"
                min={new Date().toISOString().slice(0, 10)}
              />
            </label>
            <label>
              <UsersRound />
              {t("Guests", "Goście")}
              <input
                type="number"
                name="guests"
                min="1"
                placeholder={t("Add guests", "Liczba gości")}
              />
            </label>
            <button>
              <Search size={19} />
              {t("Search", "Szukaj")}
            </button>
          </form>
        </div>
      </section>
      <section className="wrap blockSection">
        <div className="line">
          <h2>{t("Explore by occasion", "Wybierz okazję")}</h2>
          <Link href="/?view=explore">
            {t("View all experiences", "Wszystkie oferty")}{" "}
            <ArrowRight size={18} />
          </Link>
        </div>
        <div className="tiles">
          {names.map((name, i) => (
            <Link
              key={name}
              href={"/?view=explore&category=" + encodeURIComponent(name)}
            >
              <Image
                fill
                sizes="(max-width:700px) 45vw, 23vw"
                src={"/" + i + ".webp"}
                alt=""
              />
              <span>
                {pl
                  ? [
                      "Prywatna kolacja",
                      "Menu degustacyjne",
                      "Urodziny",
                      "Spotkania",
                    ][i]
                  : name}
                <ArrowUpRight />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
export function Guide({ pl }: { pl: boolean }) {
  return (
    <section id="how" className="wrap blockSection">
      <h2>{pl ? "Jak to działa" : "How it works"}</h2>
      <div className="grid gap-8 md:grid-cols-3">
        {(pl
          ? [
              "Wybierz miasto, datę i liczbę gości.",
              "Sprawdź menu i uzgodnij alergeny z restauracją.",
              "Potwierdź cenę i zasady anulowania przed płatnością.",
            ]
          : [
              "Find a chef serving your city on your chosen date.",
              "Choose a menu. Discuss allergies and kitchen needs with the restaurant.",
              "Review your price and cancellation terms before paying.",
            ]
        ).map((v, i) => (
          <article key={v}>
            <small>0{i + 1}</small>
            {v}
          </article>
        ))}
      </div>
      <Link className="btn" href="/?view=studio">
        {pl ? "Dodaj restaurację" : "List your restaurant"} <ArrowRight />
      </Link>
    </section>
  );
}
