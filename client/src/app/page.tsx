"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import ProductSuites from "@/components/landing/ProductSuites";
import WhyUs from "@/components/landing/WhyUs";
import CtaBand from "@/components/landing/CtaBand";
import Footer from "@/components/landing/Footer";
import { getThemeColor, THEME_COLOR_EVENT } from "@/lib/user-preferences";
import { useAuth } from "@/providers/AuthProvider";
import { FullPageSkeleton } from "@/components/common/LoadingSkeleton";

export default function Home() {
  const router = useRouter();
  const { firebaseUser, loading } = useAuth();

  useEffect(() => {
    if (!loading && firebaseUser) router.replace("/dashboard");
  }, [loading, firebaseUser, router]);

  useEffect(() => {
    const applyThemeColor = () => {
      document.documentElement.dataset.themeColor = getThemeColor();
    };
    applyThemeColor();
    window.addEventListener(THEME_COLOR_EVENT, applyThemeColor);
    window.addEventListener("storage", applyThemeColor);
    return () => {
      window.removeEventListener(THEME_COLOR_EVENT, applyThemeColor);
      window.removeEventListener("storage", applyThemeColor);
    };
  }, []);

  if (loading || firebaseUser) {
    return <FullPageSkeleton />;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <ProductSuites />
        <WhyUs />
        <CtaBand />
      </main>
      <Footer />
    </div>
  );
}
