import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { LogoMark } from '../components/Logo'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <LogoMark className="h-14 w-14" />
      <p className="mt-8 font-display text-7xl font-bold text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold">This road leads nowhere.</h1>
      <p className="mt-2 text-ink/60">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link to="/" className="btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" /> Back to home
      </Link>
    </div>
  )
}
