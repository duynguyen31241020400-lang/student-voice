import { defineConfig } from "wxt";

const API_URL =
  process.env.VITE_API_URL ?? "https://student-voice-beige.vercel.app";

function apiHostPermission(): string {
  try {
    return `${new URL(API_URL).origin}/*`;
  } catch {
    return "https://student-voice-beige.vercel.app/*";
  }
}

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Student Voice Writer",
    description:
      "Humanize & write assignments — EN academic / VI student voice. Google Docs.",
    permissions: [
      "sidePanel",
      "storage",
      "tabs",
      "clipboardWrite",
      "contextMenus",
      "scripting",
    ],
    host_permissions: [
      "http://localhost:3001/*",
      apiHostPermission(),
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
