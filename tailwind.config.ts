import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#1E2A78",
          primarySoft: "#293B8C",
          secondary: "#22D3EE",
          surface: "#F7F8FC",
        },
        status: {
          success: "#16A34A",
          warning: "#D97706",
          error: "#DC2626",
        },
      },
      borderRadius: {
        xl: "0.9rem",
        "2xl": "1.15rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        card: "0 8px 30px rgba(15, 23, 42, 0.08)",
        soft: "0 4px 18px rgba(30, 42, 120, 0.12)",
      },
      spacing: {
        18: "4.5rem",
      },
    },
  },
};

export default config;
