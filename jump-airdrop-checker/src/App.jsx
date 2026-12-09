import { useState } from "react";
import Checker from "./components/Checker.jsx";
import { Header, Footer, MethodNote } from "./components/Sections.jsx";

export default function App() {
  const [result, setResult] = useState(null);
  const [scenarioId, setScenarioId] = useState("base");

  return (
    <>
      <div className="wrap">
        <Header />
        <main className="checker-main">
          <div className="intro">
            <div className="eyebrow">Jumper Loyalty Pass · $JUMP</div>
            <h1>Jumper airdrop checker</h1>
            <p>Paste a public wallet address to see your Loyalty Pass XP and an unofficial Level 10+ allocation estimate. No wallet connection, no signatures, ever.</p>
          </div>
          <Checker result={result} setResult={setResult} scenarioId={scenarioId} setScenarioId={setScenarioId} />
          <MethodNote />
        </main>
      </div>
      <Footer />
    </>
  );
}
