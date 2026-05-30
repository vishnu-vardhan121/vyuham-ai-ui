import { Geist, Geist_Mono } from "next/font/google";
import GlobalLoader from "@/components/ui/GlobalLoader";
import StoreProvider from "@/store/StoreProvider";
import { LOGO_PATH } from "@/lib/brand";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Vyuham-ai | Interview & Communication Trainer",
  description:
    "AI-powered interview and communication training for students and freshers. Practice smarter. Speak better. Get interview-ready.",
  icons: {
    icon: LOGO_PATH,
    apple: LOGO_PATH,
  },
  openGraph: {
    title: "Vyuham-ai | Interview & Communication Trainer",
    images: [{ url: LOGO_PATH, alt: "Vyuham-ai" }],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <StoreProvider>
          <GlobalLoader />
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}
