import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Libre_Caslon_Text, Manrope } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "sonner";

const libreCaslonText = Libre_Caslon_Text({
  weight: "400",
  variable: "--font-libre-caslon-text",
  subsets: ["latin"],
});

const manrope = Manrope({
  weight: "400",
  variable: "--font-manrope",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://ricospanishacademy.com'),
  title: 'Academia de Español Rico | Online Spanish Classes for Filipino Learners',
  description: 'Practical online Spanish classes tailored for Filipino learners. Master A1-A2 Spanish with live classes, expert instructors, and flexible schedules.',
  keywords: ['Learn Spanish Philippines', 'Online Spanish Classes Manila', 'BPO Spanish Bilingual', 'Academia de Espanol Rico'],
  openGraph: {
    title: 'Academia de Español Rico - Learn Spanish Today',
    description: 'Practical online Spanish classes tailored for Filipino learners.',
    url: 'https://ricospanishacademy.com',
    siteName: 'Academia de Español Rico',
    locale: 'en_PH',
    type: 'website',
    images: [
      {
        url: '/assets/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Academia de Español Rico',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Academia de Español Rico - Learn Spanish Today',
    description: 'Practical online Spanish classes tailored for Filipino learners.',
    images: ['/assets/images/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("h-full", "antialiased", libreCaslonText.variable, manrope.variable, "font-sans")}
    >
      <body className="min-h-full overflow-x-hidden">
        <ClerkProvider>
          {children}
          <Toaster />
        </ClerkProvider>
      </body>
    </html>
  );
}