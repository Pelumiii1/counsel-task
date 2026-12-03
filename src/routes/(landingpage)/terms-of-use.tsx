import { createFileRoute } from '@tanstack/react-router'
import { Navbar } from '../../components/landing-page/Navbar'
import { Footer } from '../../components/landing-page/Footer'
import { TermsOfUseView } from '../../components/landing-page/TermsOfUseView'
import { buildSeoHead } from '#/lib/seo'

export const Route = createFileRoute('/(landingpage)/terms-of-use')({
  head: () =>
    buildSeoHead({
      title: 'Terms of Use',
      description:
        'Review the Terms of Use governing CounselTask’s verified lawyer-to-lawyer legal support marketplace.',
      path: '/terms-of-use',
    }),
  component: TermsOfUsePage,
})

function TermsOfUsePage() {
  return (
    <>
      <Navbar />
      <TermsOfUseView />
      <Footer />
    </>
  )
}
