import Button from '../components/Button.jsx'
import Compare from '../components/Compare.jsx'
import Contacted from '../components/Contacted.jsx'
import Founders from '../components/Founders.jsx'
import Faq from '../components/Faq.jsx'
import GreenEnding from '../components/GreenEnding.jsx'
import FundLogos from '../components/FundLogos.jsx'
import Hero from '../components/Hero.jsx'
import HeroMarks from '../components/HeroMarks.jsx'
import OpenSource from '../components/OpenSource.jsx'
import OpenTools from '../components/OpenTools.jsx'
import StackCards from '../components/StackCards.jsx'
import VaultScene from '../components/VaultScene.jsx'
import Bento from '../components/visuals/Bento.jsx'
import BinaryExplorer from '../components/visuals/BinaryExplorer.jsx'
import Engagement from '../components/visuals/Engagement.jsx'
import JobChart from '../components/visuals/JobChart.jsx'
import ModelChart from '../components/visuals/ModelChart.jsx'
import ReportView from '../components/visuals/ReportView.jsx'
import TeamGlobe from '../components/TeamGlobe.jsx'
import WorkFeatures from '../components/WorkFeatures.jsx'
import { closing, faq, features, hero, outcomes, ticker } from '../data/team.js'

export default function HomePage() {
  return (
    <>
      <Hero {...hero} scene={<><VaultScene /><HeroMarks /></>}>
        <Button href={closing.href}>{closing.cta}</Button>
        <Button href="#contacted" tone="outline">Did we contact you?</Button>
      </Hero>
      <FundLogos />
      <Contacted id="contacted" />
      <TeamGlobe id="partners" />
      <WorkFeatures id="work" items={features} label="What we do" />
      <BinaryExplorer />
      <Bento />
      <Engagement />
      <JobChart />
      <ModelChart />
      <ReportView />
      <OpenSource id="open-source" />
      <Compare id="compare" />
      <StackCards id="outcomes" {...outcomes} />
      <Founders id="team" />
      <OpenTools />
      <Faq items={faq} />
      <GreenEnding id="contact" title={closing.title} body={closing.body} ticker={ticker}>
        <Button href={closing.href} tone="dark" arrow>{closing.cta}</Button>
        <Button href="/product/" tone="clear" arrow>Explore CheatingKit</Button>
      </GreenEnding>
    </>
  )
}
