// OpenNext config for Cloudflare Workers.
// Minimal setup: in-memory cache, no R2/images bindings.
// Add R2 incremental cache later for persisted ISR — see
// https://opennext.js.org/cloudflare/caching
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig();
