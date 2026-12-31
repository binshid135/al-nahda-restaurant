import fs from "node:fs";
import { randomBytes } from "node:crypto";
const secret = () => randomBytes(24).toString("base64url");
fs.writeFileSync(
  ".env.local",
  "LOCAL_MENU=true\nAUTH_SECRET=" +
    secret() +
    "\nADMIN_EMAIL=owner@localhost.test\nADMIN_PASSWORD=" +
    secret() +
    "\nAUTH_URL=http://127.0.0.1:3000\n",
  { flag: "wx", mode: 0o600 },
);
