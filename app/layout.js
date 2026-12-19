import Companion from './_components/Companion'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/bricolage-grotesque'
import './paisa.css'
import { ClerkProvider } from '@clerk/nextjs'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'

export const metadata = { title: 'Expense | Family & friends', description: 'Share expenses in private groups.' }

export default function RootLayout({ children }) {
  return <ClerkProvider signInFallbackRedirectUrl="/dashboard/groups" signUpFallbackRedirectUrl="/dashboard/groups">
    <html lang="en" suppressHydrationWarning><body className="antialiased"><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('expense-mode')??'light'}catch{}"}}/><Toaster /><Companion>{children}</Companion></body></html>
  </ClerkProvider>
}
