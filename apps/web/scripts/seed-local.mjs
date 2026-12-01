// npm run seed:local: the demo world for trying the app by hand on the local stack.
// Uses FE1_DEMO_PASSWORD when set; otherwise generates one password for the demo accounts and prints it once.
import { randomBytes } from "node:crypto";
import { accountEmail, DEMO_TENANTS, ROLES, seed, SOLO, WRITERS } from "./local-fixture.mjs";

const given = process.env.FE1_DEMO_PASSWORD;
const password = given ?? randomBytes(12).toString("base64url");
await seed({ slots: ["demo"], password });
console.log("Seeded the local demo world:");
for (const [who, r] of Object.entries({ ...ROLES, ...WRITERS, ...SOLO })) console.log(`  ${accountEmail("demo", who)}  (${r.role}, ${DEMO_TENANTS[r.tenant].name})`);
console.log(given ? "Password: the FE1_DEMO_PASSWORD you set." : `Password for all of them: ${password}`);
