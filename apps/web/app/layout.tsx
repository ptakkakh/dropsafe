import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "Dropsafe — Solana wallet protection",
  description: "Set your pocket limit and see how much goes into your vault.",
};
export default function Layout({ children }: React.PropsWithChildren) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
