import scrollbar from 'tailwind-scrollbar'
export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {}
  },

  plugins: [
    scrollbar({nocompatible:true})
  ]
}
