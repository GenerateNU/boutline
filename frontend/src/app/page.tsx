import { LandingHero } from "@/features/landing/components/landing-hero";
import { PoolsFeature } from "@/features/landing/components/pools-feature";

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col font-manrope">
      <LandingHero />
      <PoolsFeature />
    </main>
  );
}
