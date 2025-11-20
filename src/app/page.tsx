import { VO2AnalyzerApp } from "@/components/vo2-analyzer-app";
import { Flame } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="container mx-auto px-4 py-4 flex items-center gap-2">
          <Flame className="text-primary h-7 w-7" />
          <h1 className="text-2xl font-bold text-foreground font-headline">
            VO2 Analyzer
          </h1>
        </div>
      </header>
      <main className="container mx-auto p-4 md:p-8">
        <VO2AnalyzerApp />
      </main>
    </div>
  );
}
