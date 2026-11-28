import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { Nav } from '@/components/Chrome';

export const metadata = {
  metadataBase: new URL('https://simulations-frontend.vercel.app'),
  title: 'SimulationsGH — Practical Business, Marketing & Finance Simulations',
  description: 'Work through real business, marketing, accounting, and finance case studies on a digital examination sheet.',
  icons: {
    icon: '/logo.svg',
    shortcut: '/logo.svg',
    apple: '/logo.svg'
  },
  openGraph: {
    title: 'SimulationsGH — Practical Business & Finance Simulations',
    description: 'Solve real case studies in Marketing, Accounting, and Finance on a digital examination sheet.',
    url: 'https://simulations-frontend.vercel.app',
    siteName: 'SimulationsGH',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'SimulationsGH Logo and Platform Preview'
      }
    ],
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SimulationsGH — Practical Business & Finance Simulations',
    description: 'Solve real case studies in Marketing, Accounting, and Finance on a digital examination sheet.',
    images: ['/og-image.png']
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>
          <Nav />
          <main className="container">{children}</main>
          <footer className="footer">© {new Date().getFullYear()} simulationsgh.com</footer>
        </AuthProvider>
      </body>
    </html>
  );
}
