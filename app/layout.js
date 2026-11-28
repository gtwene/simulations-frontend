import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { Nav } from '@/components/Chrome';

export const metadata = {
  title: 'SimulationsGH — Learn by doing',
  description: 'Open simulations for Marketing, Accounting, Finance and more.'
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
