import { hashPassword } from "../src/lib/password";

const password = process.argv[2];

if (!password) {
  console.error("用法：pnpm hash-password <你的口令>");
  process.exit(1);
}

if (password.length < 8) {
  console.error("口令太短了，至少 8 位。");
  process.exit(1);
}

const hash = await hashPassword(password);
console.log("");
console.log("把这一行写进 .env（以及 Vercel 的环境变量）：");
console.log("");
console.log(`ADMIN_PASSWORD_HASH="${hash}"`);
console.log("");
