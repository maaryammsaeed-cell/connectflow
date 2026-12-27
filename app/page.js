import Navbar from "@/app/components/landing/Navbar";
import Hero3D from "@/app/components/landing/Hero3D";
import StatsSection from "@/app/components/landing/StatsSection";
import FeaturesSection from "@/app/components/landing/FeaturesSection";
import IntegrationsAndHow from "@/app/components/landing/IntegrationsAndHow";
import FinalCtaAndFooter from "@/app/components/landing/FinalCtaAndFooter";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#040d0a] text-white selection:bg-emerald-500/30 selection:text-emerald-200">
      <Navbar />
      <main>
        <Hero3D />
        <StatsSection />
        <FeaturesSection />
        <IntegrationsAndHow />
      </main>
      <FinalCtaAndFooter />
    </div>
  );
}