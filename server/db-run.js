// Runs a Prisma CLI command against the Docker Postgres defined in the root .env.
// Usage: node db-run.js <prisma args>   e.g. node db-run.js migrate dev --name add_field
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node db-run.js <prisma args>");
  process.exit(1);
}

const envPath = path.resolve(__dirname, "..", ".env");
if (!fs.existsSync(envPath)) {
  console.error(`Root .env not found at ${envPath}`);
  process.exit(1);
}

const vars = {};
for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
  if (m && !line.trim().startsWith("#")) vars[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const user = vars.POSTGRES_USER || "peoplesync";
const db = vars.POSTGRES_DB || "peoplesync";
const port = vars.POSTGRES_PORT || "5433";
const password = vars.POSTGRES_PASSWORD;
if (!password) {
  console.error("POSTGRES_PASSWORD is not set in the root .env");
  process.exit(1);
}

const url = `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:${port}/${encodeURIComponent(db)}?schema=public`;
console.log(`prisma ${args.join(" ")} -> Docker Postgres at 127.0.0.1:${port}/${db}`);

const child = spawn("npx", ["prisma", ...args], {
  cwd: __dirname,
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, DATABASE_URL: url },
});
child.on("exit", (code) => process.exit(code ?? 0));
