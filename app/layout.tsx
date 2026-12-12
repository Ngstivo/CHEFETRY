import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "./style.css";
import { cookies } from "next/headers";
import { origin } from "./db";
export const metadata = {
  metadataBase: new URL(origin),
  title: "CHEFETRY · Private chefs at home",
  description:
    "Discover private dining, tasting menus and chefs for your next gathering in Poland.",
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
