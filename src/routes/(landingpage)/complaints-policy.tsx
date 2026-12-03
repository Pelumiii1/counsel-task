import { createFileRoute } from '@tanstack/react-router'
import { Navbar } from '../../components/landing-page/Navbar'
import { Footer } from '../../components/landing-page/Footer'
import { ComplaintsPolicyView } from '../../components/landing-page/ComplaintsPolicyView'
import { buildSeoHead } from '#/lib/seo'

export const Route = createFileRoute('/(landingpage)/complaints-policy')({
  head: () =>
    buildSeoHead({
      title: 'Complaints Policy',
      description:
        'How CounselTask handles and resolves service, escrow, and conduct complaints fairly and transparently.',
      path: '/complaints-policy',
    }),
  component: ComplaintsPolicyPage,
})

function ComplaintsPolicyPage() {
  return (
    <>
      <Navbar />
      <ComplaintsPolicyView />
      <Footer />
    </>
  )
}
