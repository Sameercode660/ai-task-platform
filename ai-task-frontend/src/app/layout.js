import './globals.css';
export const metadata = { title: 'AI Task Platform' };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
 
 
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';