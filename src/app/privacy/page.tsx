import Link from 'next/link'
import { SparkleIcon, ArrowLeftIcon } from '@/components/Icons'

// Describes what this demo does with data. It is not a legal privacy policy.
export default function PrivacyPage() {
  return (
    <div className="min-h-screen px-5 py-10" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: 'var(--acc)' }}
            >
              <SparkleIcon className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-base font-semibold tracking-tight" style={{ color: 'var(--text)' }}>Familiar</span>
          </div>
          <Link
            href="/auth"
            className="flex items-center gap-1.5 text-sm transition-colors hover:underline"
            style={{ color: 'var(--text-muted)' }}
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Back
          </Link>
        </div>

        <h1 className="text-2xl font-semibold mb-2" style={{ color: 'var(--text)' }}>Privacy</h1>

        <p
          className="text-xs px-3 py-2.5 rounded-lg mb-6"
          style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}
        >
          This is a portfolio demo. This page explains what the code does. It is not a legal privacy policy.
        </p>

        <div className="flex flex-col gap-4 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          <p>
            Your journal entries and tarot reading history are encrypted and saved on your own device. We don&apos;t
            keep a copy.
          </p>
          <p>
            Parts of them do leave your device when you use the advisor. If your message mentions tarot, cards, or
            readings, we send up to five recent readings and short excerpts (up to 400 characters each) from up to
            five recent journal entries, with their dates, titles, and moods. If you choose &ldquo;Ask the advisor
            about this entry,&rdquo; an excerpt of that entry becomes part of your message
            and also appears in the page&apos;s web address, so it can stay in your browser history.
          </p>
          <p>
            Those excerpts, your chat messages, and the names of your saved supplies pass through our server to our
            AI provider, Anthropic, to write the reply. We don&apos;t save them. Anthropic may keep them for a
            limited time under its own data retention policy.
          </p>
          <p>
            Your supply catalog is stored in our database so the advisor
            can read it. We log basic usage of the advisor (which model answered, token counts, and an estimated
            cost) to manage usage limits — never the text of your messages.
          </p>
        </div>
      </div>
    </div>
  )
}
