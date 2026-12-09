import { useState } from "react";
import Checker from "./components/Checker.jsx";
import { Ticker, Header, Hero, Tokenomics, Estimate, Distribution, HowItWorks, Faq, Footer } from "./components/Sections.jsx";
import { bandOf } from "./lib/model.js";

export default function App() {
  const [result, setResult] = useState(null);
  const [scenarioId, setScenarioId] = useState("base");

  return (
    <>
      <Ticker />
      <div className="wrap">
        <Header />
        <Hero />
        <div className="grid">
          <aside className="left">
            <Checker result={result} setResult={setResult} scenarioId={scenarioId} setScenarioId={setScenarioId} />
          </aside>
          <main className="right">
            <Tokenomics />
            <Estimate />
            <Distribution youBand={result ? bandOf(result.xp) : null} />
            <HowItWorks />
            <Faq />
          </main>
        </div>
      </div>
      <Footer />
    </>
  );
}
