import { execSync } from "node:child_process";
import { defineConfig } from "vite";

// The editor's own commit, shown with errors so a report says which version of the editor ran (a cached page can be
// an older one). CI sets GITHUB_SHA; locally it is read from git.
function editorVersion(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync("git rev-parse --short=7 HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "dev";
  }
}

// Relative base so the build works under any GitHub Pages path (organization or project page).
export default defineConfig({
  base: "./",
  define: { __EDITOR_VERSION__: JSON.stringify(editorVersion()) },
});
