import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'

export const metadata = { title: 'Expense | Team approvals', description: 'Submit and review team expenses.' }

export default function RootLayout({ children }) {
  return <ClerkProvider signInFallbackRedirectUrl="/dashboard/team" signUpFallbackRedirectUrl="/dashboard/team">
    <html lang="en"><body className="antialiased"><Toaster />{children}</body></html>
  </ClerkProvider>
}
