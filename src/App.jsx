import useFx from './useFx.js'
import Boot from './components/Boot.jsx'
import Cursor from './components/Cursor.jsx'
import Palette from './components/Palette.jsx'
import Background from './components/Background.jsx'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import Marquee from './components/Marquee.jsx'
import HowItWorks from './components/HowItWorks.jsx'
import BlochLab from './components/BlochLab.jsx'
import Demo from './components/Demo.jsx'
import AgentChat from './components/AgentChat.jsx'
import Features from './components/Features.jsx'
import Calculator from './components/Calculator.jsx'
import ApiExplorer from './components/ApiExplorer.jsx'
import UseCases from './components/UseCases.jsx'
import QuantumCard from './components/QuantumCard.jsx'
import Pricing from './components/Pricing.jsx'
import Faq from './components/Faq.jsx'
import Join from './components/Join.jsx'
import Leaderboard from './components/Leaderboard.jsx'
import Footer from './components/Footer.jsx'

export default function App() {
  useFx()
  return (
    <>
      <Boot />
      <Background />
      <Cursor />
      <Palette />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <HowItWorks />
        <BlochLab />
        <Demo />
        <AgentChat />
        <Features />
        <Calculator />
        <ApiExplorer />
        <UseCases />
        <QuantumCard />
        <Pricing />
        <Faq />
        <Join />
        <Leaderboard />
      </main>
      <Footer />
    </>
  )
}
