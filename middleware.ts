import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

// Define public routes
const isPublicRoute = createRouteMatcher([
  '/invoice',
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
  if (!isPublicRoute(request)) {
    await auth.protect(); // Protect all non-public routes
  }
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};