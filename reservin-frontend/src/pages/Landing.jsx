import { useState } from "react";
import Intro from "./Intro";
import PercentLoader from "../components/PercentLoader";
import Home from "./Home";

// Kunci sessionStorage -- supaya Intro cuma muncul SEKALI per sesi browser
// (tab baru/buka lagi besok = muncul lagi), bukan tiap kali klik "Beranda"
// di navbar selama sesi yang sama.
const SESSION_KEY = "reservin_intro_seen";

export default function Landing() {
  const [stage, setStage] = useState(() =>
    sessionStorage.getItem(SESSION_KEY) ? "home" : "intro"
  );

  function handleContinue() {
    setStage("loading");
  }

  function handleLoadingDone() {
    sessionStorage.setItem(SESSION_KEY, "1");
    setStage("home");
  }

  if (stage === "intro") return <Intro onContinue={handleContinue} />;
  if (stage === "loading") return <PercentLoader onDone={handleLoadingDone} />;

  return (
    <div className="animate-fade-in-slow">
      <Home />
    </div>
  );
}