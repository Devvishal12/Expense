import '@fontsource-variable/source-sans-3'
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/noto-sans-devanagari'
import {MotionRoot} from '@/components/ui/fusion'
import './paisa.css'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'
import './fintech.css'
import './motion.css'
import { Toaster } from '@/components/ui/sonner'

export const metadata = { title: 'Expense | Family & friends', description: 'Share expenses in private groups.' }

const accountAppearance = {
  variables: {
    fontFamily: 'var(--sans)',
    fontSize: 'var(--type-body)',
    colorBackground: 'var(--card)',
    colorText: 'var(--pen)',
    colorTextSecondary: 'var(--faint)',
    colorInputBackground: 'var(--card)',
    colorInputText: 'var(--pen)',
    colorPrimary: 'var(--cta-bg)',
    colorTextOnPrimaryBackground: 'var(--cta-fg)',
    borderRadius: '10px',
  },
  elements: {
    cardBox: 'expense-clerk-surface',
    userButtonPopoverCard: 'expense-clerk-surface',
    userPreviewMainIdentifier: 'expense-account-name',
    userPreviewSecondaryIdentifier: 'expense-account-username',
    userButtonPopoverActionButton: 'expense-account-action',
    formButtonPrimary: 'expense-auth-primary',
    socialButtonsBlockButton: 'expense-auth-control',
    formFieldInput: 'expense-auth-control',
  },
}

export default function RootLayout({ children }) {
  return <ClerkProvider afterSignOutUrl="/?signedOut=1" appearance={accountAppearance} signInFallbackRedirectUrl="/dashboard/groups" signUpFallbackRedirectUrl="/dashboard/groups">
    <html lang="en" suppressHydrationWarning><head>
      {/* Load saved appearance before rendering the page. */}
      {/* eslint-disable-next-line @next/next/no-sync-scripts */}
      <script src="/appearance.js"/>
    </head><body className="antialiased"><MotionRoot><Toaster />{children}</MotionRoot></body></html>
  </ClerkProvider>
}
