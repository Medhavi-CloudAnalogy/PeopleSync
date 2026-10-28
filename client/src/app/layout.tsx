import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import QueryProvider from "@/providers/QueryProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import RouteMotion from "@/components/layout/RouteMotion";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "PeopleSync",
  description: "PeopleSync - Simplifying People Management",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className="h-full antialiased font-sans"
      suppressHydrationWarning
    >
      {/* Restore the saved theme before the first paint to avoid a flash on reload. */}
      <head>
        <link rel="preconnect" href="https://fonts.cdnfonts.com" crossOrigin="anonymous" />
        <link href="https://fonts.cdnfonts.com/css/proxima-nova-2" rel="stylesheet" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
              if (localStorage.getItem("peoplesync-theme") === "dark") {
                document.documentElement.classList.add("dark");
              }
            } catch {}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <QueryProvider>
          <AuthProvider>
            <RouteMotion>{children}</RouteMotion>
          </AuthProvider>
        </QueryProvider>
        <Toaster richColors closeButton />
        <Analytics />
      </body>
    </html>
  );
}
