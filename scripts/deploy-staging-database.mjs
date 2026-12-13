import { spawnSync } from "node:child_process";
import { X509Certificate } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Pin the destination so an environment-secret mistake cannot migrate production.
const stagingRef = "hrcqhbjrlwvparialkpa";
const { SUPABASE_PROJECT_ID, SUPABASE_DB_PASSWORD } = process.env;
if (SUPABASE_PROJECT_ID !== stagingRef || !SUPABASE_DB_PASSWORD) {
  console.error("Expected the verified staging project and a database password.");
  process.exit(1);
}

const databaseUrl = new URL("postgresql://aws-0-us-east-2.pooler.supabase.com:5432/postgres");
databaseUrl.username = `postgres.${stagingRef}`;
databaseUrl.password = encodeURIComponent(SUPABASE_DB_PASSWORD);
databaseUrl.searchParams.set("sslmode", "verify-full");

// The shared pooler uses Supabase's own CA. Authenticate the download via the
// runner's public HTTPS roots and keep the extra trust local to this DB connection.
const caResponse = await fetch(
  "https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt",
  { redirect: "error", signal: AbortSignal.timeout(30000) },
);
if (!caResponse.ok) throw new Error("Could not retrieve the Supabase database CA.");
const ca = new X509Certificate(Buffer.from(await caResponse.arrayBuffer()));
if (!ca.ca || !ca.verify(ca.publicKey) || !(Date.parse(ca.validTo) > Date.now())) {
  throw new Error("Invalid Supabase database CA.");
}
const root = join(mkdtempSync(join(tmpdir(), "staging-ca-")), "root.crt");
writeFileSync(root, ca.toString(), { mode: 0o600 });
databaseUrl.searchParams.set("sslrootcert", root);

// GitHub already masks the password secret; also mask its encoded form and URL.
function mask(value) {
  const escaped = value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
  console.log(`::add-mask::${escaped}`);
}
mask(databaseUrl.password);
mask(databaseUrl.href);

console.log("Applying committed migrations to verified staging.");
const result = spawnSync(
  "supabase",
  ["db", "push", "--db-url", databaseUrl.href, "--include-all", "--yes"],
  { stdio: "inherit", env: { ...process.env, PGSSLROOTCERT: root } },
);
if (result.error) {
  console.error("Could not start the Supabase CLI.");
}
process.exit(result.status ?? 1);
