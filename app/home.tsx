import Link from "next/link";
import Image from "next/image";
import { Gallery } from "./gallery";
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
        <Gallery pl={pl} />
        <div className="wrap">
          <small>
            {t("Restaurant chefs at home", "Kucharze z restauracji u Ciebie")}
          </small>
          <h1>
            {t("Exceptional dining,", "Wyjątkowa kolacja,")}
            <br />
            <em>{t("at your table.", "przy Twoim stole.")}</em>
          </h1>
          <p>
            {t(
              "Choose a restaurant and a menu. The restaurant sends a chef from its team to cook for you and your guests.",
              "Wybierz restaurację i menu. Kucharz z jej zespołu przyjedzie do Ciebie i przygotuje posiłek dla Ciebie i Twoich gości.",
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
      <section className="wrap blockSection" id="occasions">
        <div className="line">
          <h2>{t("Explore by occasion", "Wybierz okazję")}</h2>
          <Link href="/?view=explore">
            {t("Browse restaurants", "Zobacz restauracje")}{" "}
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
    <>
      <section id="how" className="wrap blockSection">
        <div className="kitchen">
          <Image
            src="/chef.webp"
            fill
            sizes="(max-width:980px) 90vw, 45vw"
            alt={
              pl
                ? "Kucharz przygotowuje przegrzebki"
                : "Chef finishing a plate of scallops"
            }
          />
        </div>
        <div>
          <h2>{pl ? "Jak to działa" : "How it works"}</h2>
          <div>
            {(pl
              ? [
                  "Wybierz restaurację, która obsługuje Twoją okolicę w wybranym terminie.",
                  "Wybierz menu, omów alergie z restauracją i sprawdź cenę oraz zasady anulowania.",
                  "W dniu spotkania kucharz z restauracji przyjedzie pod wskazany adres i przygotuje posiłek dla Twoich gości.",
                ]
              : [
                  "Choose a restaurant that serves your area on your event date.",
                  "Pick a menu, discuss allergies with the restaurant and review the price and cancellation terms.",
                  "On the day, a chef from the restaurant comes to your home or venue to cook for your guests.",
                ]
            ).map((v, i) => (
              <article key={v}>
                <small>0{i + 1}</small>
                {v}
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="partner">
        <h2>{pl ? "Prowadzisz restaurację?" : "Run a restaurant?"}</h2>
        <Link className="btn" href="/?view=studio">
          {pl ? "Dodaj restaurację" : "List your restaurant"} <ArrowRight />
        </Link>
      </section>
    </>
  );
}
