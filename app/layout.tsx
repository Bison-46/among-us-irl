import type { Metadata } from "next";
import Script from "next/script";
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
      <body>
        {children}
        {/* Page views only. No player names, assignments, form values or game events. */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-ZQ08V6GSVV"
          strategy="afterInteractive"
        />
        <Script id="among-us-pageviews" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-ZQ08V6GSVV', {
              page_location: window.location.origin + window.location.pathname,
              page_title: 'Among Us IRL Role Generator',
              page_referrer: '',
              allow_google_signals: false,
              allow_ad_personalization_signals: false
            });
          `}
        </Script>
      </body>
    </html>
  );
}
