import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:      '#020B09',
        bg2:     '#061B16',
        card:    '#09251E',
        accent:  '#00DDAA',
        neon:    '#00FFC3',
        green2:  '#0A8065',
        binary:  '#07523F',
        border:  '#126B55',
        text:    '#F0FFF9',
        text2:   '#A3C9BA',
        failure: '#D64550',
      },
      fontFamily: {
        display: ['Orbitron', 'sans-serif'],
        ui:      ['Sora', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        neon:   '0 0 20px rgba(0,255,195,0.35), 0 0 40px rgba(0,255,195,0.15)',
        card:   '0 0 0 1px #126B55',
        'neon-sm': '0 0 8px rgba(0,255,195,0.5)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
      animation: {
        'pulse-neon': 'pulseNeon 2s ease-in-out infinite',
        'float':      'float 6s ease-in-out infinite',
        'scan':       'scan 3s linear infinite',
      },
      keyframes: {
        pulseNeon: {
          '0%, 100%': { textShadow: '0 0 10px #00FFC3, 0 0 20px #00FFC3, 0 0 40px #00FFC3' },
          '50%':      { textShadow: '0 0 20px #00FFC3, 0 0 40px #00FFC3, 0 0 80px #00FFC3' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        scan: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config
