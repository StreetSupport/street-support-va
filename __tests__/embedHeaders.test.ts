// Which pages may frame /embed: next.config.js headers(), from VA_FRAME_ANCESTORS.

import nextConfig from '../next.config.js';

interface HeaderRule { source: string; headers: { key: string; value: string }[] }

async function rules(ancestors: string | undefined): Promise<HeaderRule[]> {
  const saved = process.env.VA_FRAME_ANCESTORS;
  if (ancestors === undefined) delete process.env.VA_FRAME_ANCESTORS;
  else process.env.VA_FRAME_ANCESTORS = ancestors;
  try {
    return (await nextConfig.headers!()) as HeaderRule[];
  } finally {
    if (saved === undefined) delete process.env.VA_FRAME_ANCESTORS;
    else process.env.VA_FRAME_ANCESTORS = saved;
  }
}

function csp(list: HeaderRule[]): string | undefined {
  return list.find(r => r.source === '/embed')?.headers.find(h => h.key === 'Content-Security-Policy')?.value;
}

describe('frame-ancestors on /embed', () => {
  test('only the VA itself where VA_FRAME_ANCESTORS is unset', async () => {
    expect(csp(await rules(undefined))).toBe("frame-ancestors 'self'");
  });

  test('only the VA itself where it is empty', async () => {
    expect(csp(await rules('  '))).toBe("frame-ancestors 'self'");
  });

  test('the listed origins where it is set', async () => {
    expect(csp(await rules('https://streetsupport.net  https://www.streetsupport.net')))
      .toBe('frame-ancestors https://streetsupport.net https://www.streetsupport.net');
  });

  test('a value that would add other directives falls back to the VA itself', async () => {
    expect(csp(await rules('https://www.streetsupport.net; script-src *'))).toBe("frame-ancestors 'self'");
    expect(csp(await rules('https://streetsupport.net, https://www.streetsupport.net'))).toBe("frame-ancestors 'self'");
  });

  test('on /embed only, with the existing settings kept', async () => {
    const list = await rules('https://www.streetsupport.net');
    expect(list.map(r => r.source)).toEqual(['/embed']);
    expect(nextConfig.reactStrictMode).toBe(true);
  });
});
