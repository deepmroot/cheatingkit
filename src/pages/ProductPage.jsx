import Button from '../components/Button.jsx'
import CardGrid from '../components/CardGrid.jsx'
import Evidence from '../components/Evidence.jsx'
import Faq from '../components/Faq.jsx'
import Features from '../components/Features.jsx'
import Harnesses from '../components/Harnesses.jsx'
import Hero from '../components/Hero.jsx'
import HeroScene from '../components/HeroScene.jsx'
import Install from '../components/Install.jsx'
import NumberedList from '../components/NumberedList.jsx'
import Research from '../components/Research.jsx'
import { applications, faq, features, hero, products } from '../data/product.js'

export default function ProductPage() {
  return (
    <>
      <Hero {...hero} scene={<HeroScene />}>
        <Button href="#install">Install ck</Button>
        <Button href="/docs/" tone="outline">Read the docs</Button>
      </Hero>
      <Features items={features} label="How CheatingKit works" />
      <Evidence />
      <CardGrid id="parts" title="One CLI, four parts" items={products} />
      <NumberedList id="applications" title="What people take apart" items={applications} />
      <Harnesses />
      <Research />
      <Faq items={faq} />
      <Install />
    </>
  )
}
