import Landscape from '@/components/Landscape'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/jetbrains-mono'
import {MotionRoot} from '@/components/ui/fusion'
import './paisa.css'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'
import './landscape.css'
import { Toaster } from '@/components/ui/sonner'

export const metadata = { title: 'Expense | Family & friends', description: 'Share expenses in private groups.' }

const accountAppearance = {
  variables: {
    fontFamily: '"DM Sans Variable", sans-serif',
    colorBackground: 'var(--card)',
    colorText: 'var(--pen)',
    colorTextSecondary: 'var(--faint)',
    colorInputBackground: 'var(--card)',
    colorInputText: 'var(--pen)',
    colorPrimary: 'var(--cta-bg)',
    colorTextOnPrimaryBackground: 'var(--cta-fg)',
    borderRadius: '0.85rem',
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
  return <ClerkProvider appearance={accountAppearance} signInFallbackRedirectUrl="/dashboard/groups" signUpFallbackRedirectUrl="/dashboard/groups">
    <html lang="en" suppressHydrationWarning><head>
      {/* Load saved appearance before rendering the page. */}
      {/* eslint-disable-next-line @next/next/no-sync-scripts */}
      <script src="/appearance.js"/>
    </head><body className="antialiased"><Landscape/><MotionRoot><Toaster />{children}</MotionRoot></body></html>
  </ClerkProvider>
}
