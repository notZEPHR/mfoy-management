import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Bebas_Neue } from "next/font/google";
import "./globals.css";
import {Toaster} from "sonner";
import {ThemeProvider} from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";
import {AuthProvider} from "@/lib/context/auth-context";
import {NetworkProvider} from "@/components/providers/network-provider";
import {OfflineBanner} from "@/components/network/offiline-banner";
import TanstackProvider from "@/components/providers/tanstack-provider";
import RealtimeProvider from "@/components/providers/realtime-provider";
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Analytics } from "@vercel/analytics/next"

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
  title: "Archispace Management",
  description: "A Management web application for hotels and hardware stores",
    icons: {
      icon: "/logo.png"
    }
};

export default function RootLayout(props: LayoutProps<"/">) {
  return (
          <html lang="en" className={cn("font-sans", inter.variable)} suppressHydrationWarning={true}>
            <head />
            <body className={`${geistSans.variable} ${geistMono.variable} ${bebasNeue.variable} antialiased`}>
                <NetworkProvider>
                    <TanstackProvider>
                            <AuthProvider>
                                <RealtimeProvider>
                                    <ThemeProvider
                                        attribute="class"
                                        defaultTheme="system"
                                        enableSystem
                                        disableTransitionOnChange
                                    >
                                        <OfflineBanner/>
                                        {props.children}
                                        <Toaster position="top-right" duration={3000} richColors/>
                                    </ThemeProvider>
                                </RealtimeProvider>
                            </AuthProvider>
                    </TanstackProvider>
                </NetworkProvider>
                <SpeedInsights/>
                <Analytics/>
            </body>
          </html>
  );
}
