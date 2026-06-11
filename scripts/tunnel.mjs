import ngrok from "@ngrok/ngrok";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env.local manually since this script runs outside Next.js
try {
  const env = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
  for (const line of env.split("\n")) {
    const [k, ...rest] = line.split("=");
    if (k && rest.length && !process.env[k.trim()]) {
      process.env[k.trim()] = rest.join("=").trim();
    }
  }
} catch {}

const authtoken = process.env.NGROK_AUTHTOKEN;
if (!authtoken) {
  console.error("Error: NGROK_AUTHTOKEN not set in .env.local");
  console.error("Get a free token at https://dashboard.ngrok.com/get-started/your-authtoken");
  process.exit(1);
}

// Wait for Next.js to be ready
await new Promise((r) => setTimeout(r, 3000));

const listener = await ngrok.forward({
  addr: 3000,
  authtoken,
});

const url = listener.url();
console.log("\n========================================");
console.log("  Invoice app is LIVE");
console.log(`  URL: ${url}`);
console.log("  Share this link with your father");
console.log("  Link expires when you stop the server");
console.log("========================================\n");
