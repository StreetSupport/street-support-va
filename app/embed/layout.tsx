import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Street Support Assistant',
  robots: { index: false, follow: false },
};

// The website frames this page and draws the panel around it, so the page
// itself has no background and fills the frame. Only this route gets these rules.
const EMBED_PAGE_CSS = 'html, body { height: 100%; margin: 0; background: transparent; }';

export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{EMBED_PAGE_CSS}</style>
      {children}
    </>
  );
}
