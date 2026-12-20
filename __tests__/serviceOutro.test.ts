// Issue #147 (18 December 2026): the lines under the service cards showed
// their web addresses as plain text, so they couldn't be clicked.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ServiceOutro, parseServiceContent } from '../components/ChatWidget';

describe('the lines under the service cards', () => {
  test('their web addresses and phone numbers are links', () => {
    const outro = 'Browse services for immigration or asylum in Coventry:\nhttps://streetsupport.net/find-help/category/?category=immigration&location=coventry\n\nRead more about this:\nhttps://www.gov.uk/asylum-support\n\nOr call 0808 800 0000';
    const html = renderToStaticMarkup(createElement(ServiceOutro, { text: outro }));
    expect(html).toContain('href="https://streetsupport.net/find-help/category/?category=immigration&amp;location=coventry"');
    expect(html).toContain('href="https://www.gov.uk/asylum-support"');
    expect(html).toContain('href="tel:08088000000"');
    expect(html).toContain('break-all');
  });

  test('the closing text the parser collects is what goes in', () => {
    const parsed = parseServiceContent('IF YOU NEED MORE HELP\n---\nRead more about this:\nhttps://www.gov.uk/asylum-support');
    const html = renderToStaticMarkup(createElement(ServiceOutro, { text: parsed.outro }));
    expect(html).toContain('href="https://www.gov.uk/asylum-support"');
  });
});
