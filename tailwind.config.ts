import type { Config } from "tailwindcss";
const config: Config = { content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"], theme: { extend: { colors: { ink:"#18221f", forest:"#1d5b48", mint:"#dff4e9", paper:"#f7f8f5", coral:"#ff765e" }, boxShadow:{ soft:"0 18px 55px rgba(23,45,35,.08)" } } }, plugins: [] };
export default config;