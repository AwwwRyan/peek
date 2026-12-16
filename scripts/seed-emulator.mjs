// Local emulator only: marks an email as a founder (can join without an invite). Usage: node scripts/seed-emulator.mjs you@example.com
const email = process.argv[2]
if (!email) throw new Error('Usage: node scripts/seed-emulator.mjs <founder email>')
const project = process.env.GCLOUD_PROJECT ?? 'peek-b0d6c'
const res = await fetch(`http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents/config/app`, {
  method: 'PATCH',
  headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields: { founderEmails: { arrayValue: { values: [{ stringValue: email }] } } } }),
})
if (!res.ok) throw new Error(`Seed failed: ${res.status} ${await res.text()}`)
console.log(`config/app.founderEmails = [${email}]`)
