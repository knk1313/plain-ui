import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";

// 部品を1つずつ確かめる Storybook。pnpm storybook で開く
const config: StorybookConfig = {
  stories: ["../components/**/*.stories.tsx"],
  framework: "@storybook/react-vite",
  // 利用状況を外に送らない
  core: { disableTelemetry: true },
  // Tailwind CSS v4 のクラスを、preview.css から生成する
  viteFinal: async viteConfig => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
  }),
};

export default config;
