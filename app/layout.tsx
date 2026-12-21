import "@fontsource/manrope/500.css";
import "./style.css";
export const metadata = {
  title: "SOLEN — Form / Light",
  description: "Collection 001 • Shaped by light",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
