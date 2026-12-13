// The /embed page: the chat alone, already open, filling the website's frame.

import { renderToStaticMarkup } from 'react-dom/server';
import EmbedPage from '../app/embed/page';
import ChatWidget from '../components/ChatWidget';

describe('The /embed page', () => {
  const html = renderToStaticMarkup(<EmbedPage />);

  test('shows the chat, already open', () => {
    expect(html).toContain('role="dialog"');
    expect(html).toContain('Street Support Assistant');
  });

  test('has no launcher and no demo text', () => {
    expect(html).not.toContain('ssn-va-launcher');
    expect(html).not.toContain('Virtual Assistant Demo');
    expect(html).not.toContain('Click the chat button');
  });

  test('fills its frame instead of placing itself as a fixed panel', () => {
    const dialogClass = /role="dialog"[^>]*class="([^"]*)"|class="([^"]*)"[^>]*role="dialog"/.exec(html);
    const classes = (dialogClass?.[1] ?? dialogClass?.[2] ?? '').split(' ');
    expect(classes).toEqual(expect.arrayContaining(['w-full', 'h-full']));
    expect(classes).not.toContain('fixed');
    expect(classes).not.toContain('sm:h-[640px]');
  });

  test('keeps the exits', () => {
    expect(html.match(/Exit this page/g)?.length).toBeGreaterThanOrEqual(2);
  });
});

describe('The widget elsewhere', () => {
  test('still places itself as a fixed panel', () => {
    const html = renderToStaticMarkup(<ChatWidget isOpen onClose={() => {}} />);
    expect(html).toContain('fixed inset-0');
    expect(html).toContain('sm:h-[640px]');
  });
});
