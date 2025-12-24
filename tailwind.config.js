/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                'uno-red': '#ef4444',
                'uno-blue': '#3b82f6',
                'uno-green': '#22c55e',
                'uno-yellow': '#eab308',
                'dark-bg': '#0b0e11',
                'dark-surface': '#15191c',
                'dark-lighter': '#1e2329',
                'primary-blue': '#3b82f6',
            },
        },
    },
    plugins: [],
}
