import { execSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

function commit(): string {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "local";
  }
}
const build = `${version}-${commit()}`;

// Where the help links point, taken from where the app is built, not written here.
function repository(): string {
  const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: slug } = process.env;
  if (owner && slug) return `https://github.com/${owner}/${slug}`;
  try {
    const origin = execSync("git remote get-url origin", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    const found = /github\.com[:/]([^/]+)\/(.+?)(\.git)?$/.exec(origin);
    return found ? `https://github.com/${found[1]}/${found[2]}` : "";
  } catch {
    return "";
  }
}

// The author's own site: built from the author's repository, not a copy of it. While
// developing only with SQ_OWNER_BUILD=1, as the browser checks do. Only this build may use the author's database (see src/supabase.ts).
const ownerBuild = (command: string) => process.env.SQ_OWNER_BUILD === "1" || (command === "build" && /^https:\/\/github\.com\/holtropaf\/sidequest$/i.test(repository()));

// Gives the service worker the list of this build's files and a cache of its
// own, and publishes the version for "Check for updates".
function serviceWorker(): Plugin {
  let outDir = "dist";
  const filesIn = (dir: string, prefix = ""): string[] => readdirSync(join(dir, prefix)).flatMap((name) => {
    const path = prefix ? `${prefix}/${name}` : name;
    return statSync(join(dir, path)).isDirectory() ? filesIn(dir, path) : [path];
  });
  return {
    name: "sidequest-service-worker",
    apply: "build",
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    closeBundle() {
      // Not needed to run the app: the social preview image and these two.
      const skip = new Set(["sw.js", "version.json", "og.png", "index.html"]);
      const files = ["/", ...filesIn(outDir).filter((path) => !skip.has(path)).map((path) => `/${path}`)];
      const worker = readFileSync(join(outDir, "sw.js"), "utf8")
        .replace('"__BUILD__"', JSON.stringify(build))
        .replace("/*__PRECACHE__*/[]", JSON.stringify(files));
      writeFileSync(join(outDir, "sw.js"), worker);
      writeFileSync(join(outDir, "version.json"), JSON.stringify({ version, build }));
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [react(), serviceWorker()],
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __APP_BUILD__: JSON.stringify(build),
    __OWNER_BUILD__: JSON.stringify(ownerBuild(command)),
    __REPO_URL__: JSON.stringify(repository()),
    __APP_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
}));
