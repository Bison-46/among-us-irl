import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Among Us IRL Role Generator",
  description: "A kid-friendly space-party role generator for in-person games.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
