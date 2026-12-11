import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { ThemeProvider } from '@/lib/theme';
import { Nav } from '@/components/Chrome';

export const metadata = {
  metadataBase: new URL('https://simulations-frontend.vercel.app'),
  title: 'Baobab Simulations — Practical Business & Management Simulations',
  description: 'Work through real business and management case studies on a digital examination sheet. Intellectually Curious!',
  icons: {
    icon: '/baobab-icon.png',
    shortcut: '/baobab-icon.png',
    apple: '/baobab-icon.png'
  },
  openGraph: {
    title: 'Baobab Simulations — Practical Business & Management Simulations',
    description: 'Solve real business and management case studies on a digital examination sheet.',
    url: 'https://simulations-frontend.vercel.app',
    siteName: 'Baobab Simulations',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Baobab Simulations — Intellectually Curious!'
      }
    ],
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Baobab Simulations — Practical Business & Management Simulations',
    description: 'Solve real business and management case studies on a digital examination sheet.',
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
        <ThemeProvider>
          <AuthProvider>
            <Nav />
            <main className="container">{children}</main>
            <footer className="footer">© {new Date().getFullYear()} Baobab Simulations • Intellectually Curious!</footer>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
