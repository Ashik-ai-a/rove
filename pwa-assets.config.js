import {
  defineConfig,
  minimal2023Preset,
} from "@vite-pwa/assets-generator/config";

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: {
      sizes: [512],
      resizeOptions: { background: "#A6422B" },
      padding: 0.18,
    },
  },
  images: ["public/rove-icon.svg"],
});
