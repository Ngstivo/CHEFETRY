import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "./style.css";
import "./cinema.css";
import { cookies } from "next/headers";
import { origin } from "./db";
export const metadata = {
  metadataBase: new URL(origin),
  title: "CHEFETRY · Restaurant chefs at your table",
  description:
    "Choose a restaurant in Poland and explore its menus. A chef from the restaurant cooks for your guests at your home or event venue.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={(await cookies()).get("lang")?.value === "pl" ? "pl" : "en"}>
      <body>{children}</body>
    </html>
  );
}
