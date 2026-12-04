import './globals.css';
import Shell from '../components/Shell.js';

export const metadata = { title: 'Astrology & Numerology Booking' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning><Shell>{children}</Shell></body>
    </html>
  );
}
