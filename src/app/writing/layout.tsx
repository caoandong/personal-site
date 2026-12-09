import { ThemeToggle } from '@/components/ThemeToggle'
import { BackButton } from '@/components/BackButton'
import { layout } from '@/lib/typography'

// Each page owns its reveal. Posts reveal inside their <article>, so wrapping children in a
// Stagger here would put every post element behind two reveals.
export default function BlogLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className={layout.container}>
      <header className={layout.header}>
        <BackButton fallback="/" />
        <ThemeToggle />
      </header>
      {children}
    </div>
  )
}
