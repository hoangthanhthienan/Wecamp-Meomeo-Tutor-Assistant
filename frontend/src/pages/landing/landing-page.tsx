import { useRef } from "react";

import { DemoSection } from "../../components/landing/demo-section";
import { FallingStationery } from "../../components/landing/falling-stationery";
import { PaperBackground } from "../../components/landing/paper-background";
import { FaqSection } from "../../components/landing/faq-section";
import { FeaturesSection } from "../../components/landing/features-section";
import { HeroSection } from "../../components/landing/hero-section";
import { HowItWorksSection } from "../../components/landing/how-it-works-section";
import { LandingFooter } from "../../components/landing/landing-footer";
import { LandingHeader } from "../../components/landing/landing-header";
import { LoopRibbon } from "../../components/landing/loop-ribbon";
import { StrugglesSection } from "../../components/landing/struggles-section";
import { useScrollVars } from "../../components/landing/use-scroll-vars";
import "../../components/landing/landing.css";
import "../../components/landing/landing-motion.css";
import "../../components/landing/landing-demo.css";
import "../../components/landing/landing-story.css";

export function LandingPage() {
  const root = useRef<HTMLDivElement>(null);
  useScrollVars(root);

  return (
    <div className="landing" ref={root}>
      <a className="landing-skip" href="#main">
        Skip to content
      </a>
      <div className="landing-progress" aria-hidden="true" />
      <PaperBackground />
      <FallingStationery />
      <LandingHeader />
      <main id="main">
        <StrugglesSection />
        <HeroSection />
        <LoopRibbon />
        <FeaturesSection />
        <DemoSection />
        <HowItWorksSection />
        <FaqSection />
      </main>
      <LandingFooter />
    </div>
  );
}
