import { createFileRoute } from '@tanstack/react-router'
import { Navbar } from '../../components/landing-page/Navbar'
import { Hero } from '../../components/landing-page/Hero'
import { Problem } from '../../components/landing-page/Problem'
import { Verification } from '../../components/landing-page/Verification'
import { HowItWorks } from '../../components/landing-page/HowItWorks'
import { TwoWaysIn } from '../../components/landing-page/TwoWaysIn'
import { TaskMarketplace } from '../../components/landing-page/TaskMarketplace'
import { UserDashboard } from '../../components/landing-page/UserDashboard'
import { Pricing } from '../../components/landing-page/Pricing'
import { HelpSupport } from '../../components/landing-page/HelpSupport'
import { CallToAction } from '../../components/landing-page/CallToAction'
import { Footer } from '../../components/landing-page/Footer'
import { buildSeoHead } from '#/lib/seo'

export const Route = createFileRoute('/(landingpage)/')({
  head: () => buildSeoHead({ path: '/' }),
  component: Home,
})

function Home() {
  return (
    <>
      <Navbar />
      <Hero />
      <Problem />
      <Verification />
      <HowItWorks />
      <TwoWaysIn />
      <TaskMarketplace />
      <UserDashboard />
      <Pricing />
      <HelpSupport />
      <CallToAction />
      <Footer />
    </>
  )
}
