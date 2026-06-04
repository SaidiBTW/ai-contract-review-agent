import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ContractAI",
  description: "AI-Powered Contract Reviewer",
};

import { Providers } from "@/components/providers";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
