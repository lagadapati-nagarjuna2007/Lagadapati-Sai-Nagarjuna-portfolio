import "@fontsource-variable/dm-sans";
import "@fontsource/caveat/700.css";
import "./style.css";
export const metadata = { title: "Portfolio" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
