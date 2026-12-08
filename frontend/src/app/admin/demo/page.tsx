import { notFound } from "next/navigation";

import { BackButton } from "@/components/primitives/back-button";
import { Background } from "@/components/primitives/background";
import { DEMO_TOOLS_ENABLED } from "@/features/demo/demo-tools-enabled";

import { DemoScenarios } from "./_components/demo-scenarios";

export default function DemoPage() {
  if (!DEMO_TOOLS_ENABLED) {
    notFound();
  }

  return (
    <main className="relative isolate mx-auto flex w-full max-w-mobile flex-col gap-6 overflow-hidden px-7 py-5">
      <Background version={4} className="opacity-50" />
      <BackButton href="/admin/tournaments" className="self-start" />
      <h1 className="text-xl font-medium text-brand">Demo Scenarios</h1>
      <DemoScenarios />
    </main>
  );
}
