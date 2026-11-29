const ref = process.env.SUPABASE_PROJECT_ID;
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!ref || !/^[a-z0-9]{20}$/u.test(ref) || !token) throw new Error("Missing auth configuration");
const url = `https://api.supabase.com/v1/projects/${ref}/config/auth`;
const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
async function read() {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`Auth configuration read failed (${r.status})`);
  return r.json();
}
const config = await read();
const patch = {};
for (const kind of ["confirmation", "magic_link"]) {
  for (const key of [`mailer_subjects_${kind}`, `mailer_templates_${kind}_content`]) {
    const current = config[key];
    if (typeof current !== "string") continue;
    const next = current
      .replace(
        /ProtoTower is in beta\.\s*We are continuing to test it, and some features are not functional yet\./giu,
        "",
      )
      .replace(/the ProtoTower beta/giu, "ProtoTower");
    if (/\bbeta\b/iu.test(next)) throw new Error("Unrecognized email wording requires review");
    if (next !== current) patch[key] = next;
  }
}
if (Object.keys(patch).length) {
  const res = await fetch(url, { method: "PATCH", headers, body: JSON.stringify(patch) });
  if (!res.ok) throw new Error(`Email copy update failed (${res.status})`);
  const saved = await read();
  if (Object.entries(patch).some(([key, val]) => saved[key] !== val))
    throw new Error("Email copy verification failed");
}
console.log("Hosted sign-in email wording verified.");
