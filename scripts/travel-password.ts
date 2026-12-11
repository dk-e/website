import { $ } from "bun";

const path = `${import.meta.dir}/../.env.local`;
const file = Bun.file(path);
const current = (await file.exists()) ? await file.text() : "";
if (/^TRAVEL_ADMIN_PASSWORD=/m.test(current)) {
  console.log(
    "TRAVEL_ADMIN_PASSWORD is already set in .env.local. Edit that value to change it; changing it signs out existing sessions.",
  );
} else {
  const password = crypto
    .getRandomValues(new Uint8Array(24))
    .toBase64({ alphabet: "base64url" });
  await Bun.write(
    file,
    `${current.trimEnd()}\n\n# Travel editor — keep private; also set this in your hosting environment.\nTRAVEL_ADMIN_PASSWORD=${password}\n`,
  );
  // Bun.write ignores `mode`, so lock the file down separately.
  await $`chmod 600 ${path}`;
  console.log(
    `Your travel admin password: ${password}\n\nSaved to .env.local. Restart the dev server, then open /admin/travel.\nFor production, add TRAVEL_ADMIN_PASSWORD to your hosting environment and redeploy.`,
  );
}
