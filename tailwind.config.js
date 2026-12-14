/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'ss-primary': '#236c58', // Brand green, 6.25:1 with white (WCAG AA)
        'ss-secondary': '#721b78',
        'ss-accent': '#086049',
        'ss-bg': '#f5f5f5',
        'ss-text': '#1a1a1a',
      },
      width: {
        'widget': '480px',
      },
      height: {
        'widget': '640px',
      },
      screens: {
        // A device with a mouse or trackpad: a desktop or laptop. The website's panel is
        // 480px wide there, so width alone would give the phone layout inside the frame.
        'desk': { raw: '(hover: hover) and (pointer: fine)' },
      },
    },
  },
  plugins: [],
}
