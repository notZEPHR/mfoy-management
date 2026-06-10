import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Bebas_Neue } from "next/font/google";
import "./globals.css";
import {Toaster} from "sonner";
import {ThemeProvider} from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";
import {AuthProvider} from "@/lib/context/auth-context";

const inter = Inter({
  subsets:['latin'],
  variable:'--font-sans'
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const bebasNeue = Bebas_Neue({
  variable: "--font-bebas-neue",
  subsets: ["latin"],
  weight: "400"
})

export const metadata: Metadata = {
  title: "Babanse Management",
  description: "Management web application",
};

export default function RootLayout(props: LayoutProps<"/">) {
  return (
      <AuthProvider>
        <html lang="en" suppressHydrationWarning className={cn("font-sans", inter.variable)}>
          <body className={`${geistSans.variable} ${geistMono.variable} ${bebasNeue.variable} antialiased`}>
            <ThemeProvider
              attribute="class"
              defaultTheme="light"
              enableSystem={false}
              disableTransitionOnChange
            >
              {props.children}
              <Toaster position="top-right" duration={1500}/>
            </ThemeProvider>
          </body>
        </html>
      </AuthProvider>
  );
}
