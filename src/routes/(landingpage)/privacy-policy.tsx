import { createFileRoute } from '@tanstack/react-router'
import { Navbar } from '../../components/landing-page/Navbar'
import { Footer } from '../../components/landing-page/Footer'
import { PrivacyPolicyView } from '../../components/landing-page/PrivacyPolicyView'
import { buildSeoHead } from '#/lib/seo'

export const Route = createFileRoute('/(landingpage)/privacy-policy')({
  head: () =>
    buildSeoHead({
      title: 'Privacy Policy',
      description:
        'Learn how CounselTask collects, uses, and safeguards legal practitioners’ personal and credential data.',
      path: '/privacy-policy',
    }),
  component: PrivacyPolicyPage,
})

function PrivacyPolicyPage() {
  return (
    <>
      <Navbar />
      <PrivacyPolicyView />
      <Footer />
    </>
  )
}
