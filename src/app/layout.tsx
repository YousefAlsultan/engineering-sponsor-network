import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import './student-profile.css';
import './selected-design.css';
import './annotation-refinements.css';
import './account-access.css';
import './sponsor-intelligence.css';
import { SavedSponsorsProvider } from '@/components/saved-sponsors-provider';
import SponSierraShell from '@/components/sponsierra-shell';
import {SvePublicProvider} from '@/components/sve-public';
export const metadata: Metadata = {
  title: 'SponSierra | Engineering Your Next Breakthrough',
  description: 'Discover source-backed sponsorship opportunities and match with industry support for university engineering teams.'
};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body><SvePublicProvider><SavedSponsorsProvider><SponSierraShell>{children}</SponSierraShell></SavedSponsorsProvider></SvePublicProvider></body></html>;
}
