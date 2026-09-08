/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './index.html',
        './src/**/*.{js,jsx,ts,tsx}'
    ],
    theme: {
        extend: {
            colors: {
                terracotta: {
                    DEFAULT: '#B85450',
                    hover: '#9E4541',
                    light: '#F9E9E7'
                },
                sand: {
                    DEFAULT: '#F5EFE6',
                    card: '#FFFCF8',
                    border: '#E8DFD3',
                    hover: '#EDE4D7'
                },
                sage: {
                    DEFAULT: '#8A9A8C',
                    dark: '#6E7E70',
                    light: '#E5EBE6'
                },
                charcoal: {
                    DEFAULT: '#1A1A1A',
                    muted: '#5A5A5A'
                }
            },
            fontFamily: {
                fraunces: ['Fraunces', 'serif'],
                jakarta: ['Plus Jakarta Sans', 'sans-serif']
            },
            borderRadius: {
                card: '32px',
                pill: '999px',
                input: '16px'
            },
            boxShadow: {
                soft: '0 4px 24px rgba(26, 26, 26, 0.06)',
                paper: '0 2px 12px rgba(26, 26, 26, 0.04)',
                lifted: '0 8px 32px rgba(26, 26, 26, 0.08)'
            }
        }
    },
    plugins: []
};
