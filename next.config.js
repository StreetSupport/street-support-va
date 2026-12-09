// Which pages may show /embed in a frame: VA_FRAME_ANCESTORS, space-separated
// origins (for example "https://streetsupport.net https://www.streetsupport.net").
// Unset or empty, only the VA's own address may. A value with ";" or "," would
// add other policy directives, so it is ignored in the same way. Read when the
// app is built, so a change needs a new deployment.
function frameAncestors(value = process.env.VA_FRAME_ANCESTORS) {
  const sources = (value || '').split(/\s+/).filter(Boolean);
  if (sources.length === 0 || /[;,]/.test(value)) return "'self'";
  return sources.join(' ');
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/embed',
        headers: [
          { key: 'Content-Security-Policy', value: `frame-ancestors ${frameAncestors()}` },
        ],
      },
    ];
  },
}

module.exports = nextConfig
