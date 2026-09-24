"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import ProductSuites from "@/components/landing/ProductSuites";
import WhyUs from "@/components/landing/WhyUs";
import CtaBand from "@/components/landing/CtaBand";
import Footer from "@/components/landing/Footer";
import { useAuth } from "@/providers/AuthProvider";

export default function Home() {
  const router = useRouter();
  const { firebaseUser, loading } = useAuth();

  useEffect(() => {
    if (!loading && firebaseUser) router.replace("/dashboard");
  }, [loading, firebaseUser, router]);

  if (loading || firebaseUser) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">Loading...</div>;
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
