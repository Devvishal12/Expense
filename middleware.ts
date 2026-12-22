import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { websiteSessionCookie, verifyWebsiteSession } from '@/lib/website-session.mjs';

// Define public routes
const isPublicRoute = createRouteMatcher([
  '/invoice',
  '/about',
  '/paisa-mic.js',
  '/api/mobile',
  '/api/mobile/website-link',
  '/api/parse-expense',
  '/mobile-sign-in(.*)',
  '/',              // Add root route for homepage
  '/sign-in(.*)',   // Keep sign-in routes public
  // Add any other public routes you need
]);

export default clerkMiddleware(async (auth, request) => {
  if (isPublicRoute(request)) return;
  const { userId, sessionId } = await auth();
  if (await verifyWebsiteSession(process.env.CLERK_SECRET_KEY, userId, sessionId, request.cookies.get(websiteSessionCookie)?.value)) return;
  if (request.nextUrl.pathname.startsWith('/api/')) return NextResponse.json({}, {status: 401});
  return NextResponse.redirect(new URL('/sign-in', request.url), 303);
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};