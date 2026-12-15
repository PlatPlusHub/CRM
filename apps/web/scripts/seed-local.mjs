// npm run seed:local: the demo world for trying the app by hand on the local stack.
// Uses FE1_DEMO_PASSWORD when set; otherwise generates one password for the demo accounts and prints it once.
import { randomBytes } from "node:crypto";
import { demoAccountLines, seed } from "./local-fixture.mjs";

// --list: print the accounts and their viewpoints only, seeding nothing (start-local shows them this way).
if (process.argv.includes("--list")) {
  for (const line of demoAccountLines()) console.log(`  ${line}`);
  process.exit(0);
}

const given = process.env.FE1_DEMO_PASSWORD;
const password = given ?? randomBytes(12).toString("base64url");
await seed({ slots: ["demo"], password });
console.log("Seeded the local demo world:");
for (const line of demoAccountLines()) console.log(`  ${line}`);
console.log(given ? "Password: the FE1_DEMO_PASSWORD you set." : `Password for all of them: ${password}`);
