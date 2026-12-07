import React from "react";
import SolutionSection from "./_components/SolutionSection";
import AnalyticsSection from "./_components/AnalyticsSection";
import CallToAction from "./_components/CallToAction";
import ProblemSection from "./_components/ProblemSection";
import Hero from "./_components/Hero";

export default function Home() {
  return (
    <>
      <Hero />
      <ProblemSection />
      <SolutionSection />
      <AnalyticsSection />
      <CallToAction />
    </>
  );
}
