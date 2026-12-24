import "@fontsource/manrope/500.css";
import "./style.css";
import "./shop.css";
export const metadata = {
  title: "SOLEN — Form / Light",
  description: "Explore SOLEN’s fashion edit, from everyday layers and tailoring to shoes, bags and accessories. Shop complete looks in Studio.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* Writing extensions add attributes to body before React hydrates. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
