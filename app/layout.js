import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'

export const metadata = { title: 'Expense | Family & friends', description: 'Share expenses in private groups.' }

export default function RootLayout({ children }) {
  return <ClerkProvider signInFallbackRedirectUrl="/dashboard/groups" signUpFallbackRedirectUrl="/dashboard/groups">
    <html lang="en"><body className="antialiased"><Toaster />{children}</body></html>
  </ClerkProvider>
}
