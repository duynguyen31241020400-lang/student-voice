import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Student Voice Writer",
    description: "Viết & humanize văn tiếng Việt giọng sinh viên năm 2 — Google Docs",
    permissions: ["sidePanel", "storage", "tabs", "clipboardWrite"],
    host_permissions: [
      "http://localhost:3001/*",
      "https://docs.google.com/*",
    ],
    side_panel: {
      default_path: "sidepanel.html",
    },
    action: {
      default_title: "Student Voice",
    },
  },
});
