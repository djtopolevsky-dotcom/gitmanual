import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Локальна панель адміністратора — Довідник репозиторіїв",
  description: "Локальний інструмент розробки для підготовки репозиторіїв і керування статичним сайтом.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  );
}
