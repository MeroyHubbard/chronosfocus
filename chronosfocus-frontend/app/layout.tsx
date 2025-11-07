import type { Metadata } from "next";

// Root layout for ChronosFocus application
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "ChronosFocus - Privacy-First Time Management",
  description: "Privacy-First Time Management & Focus Tracking Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}




