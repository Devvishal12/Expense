import Companion from './_components/Companion'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/bricolage-grotesque'
import './paisa.css'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'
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
    colorPrimary: 'var(--butter)',
    colorTextOnPrimaryBackground: '#1b1b1f',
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
    <html lang="en" suppressHydrationWarning><body className="antialiased"><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('expense-mode')??'light'}catch{}"}}/><Toaster /><Companion>{children}</Companion></body></html>
  </ClerkProvider>
}
