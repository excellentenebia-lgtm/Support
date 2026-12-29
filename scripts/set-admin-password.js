const readline = require("readline");
const bcrypt = require("bcryptjs");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question("Enter the new admin password (input is visible): ", async (password) => {
  rl.close();
  if (!password || password.length < 12) {
    console.error("Use a password with at least 12 characters.");
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  console.log("\nCopy this hash into your hosting provider's ADMIN_PASSWORD_HASH secret:");
  console.log(hash);
  console.log("\nThe password itself is not written to any project file.");
});
