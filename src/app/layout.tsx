import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import './student-profile.css';
import './selected-design.css';
import './annotation-refinements.css';
import './account-access.css';
import { SavedSponsorsProvider } from '@/components/saved-sponsors-provider';
import SponSierraShell from '@/components/sponsierra-shell';
export const metadata: Metadata = {
  title: 'SponSierra | Engineering Your Next Breakthrough',
  description: 'Discover source-backed sponsorship opportunities and match with industry support for university engineering teams.'
};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body><SavedSponsorsProvider><SponSierraShell>{children}</SponSierraShell></SavedSponsorsProvider></body></html>;
}
