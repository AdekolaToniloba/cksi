// scripts/check-user.js
//
// Reports whether an account exists, its role, and whether it still uses a
// known default password, without printing the password or its hash.
//
//   node scripts/check-user.js admin@cksi.org
//
// If "Uses a known default password" is yes, reset it immediately with
// scripts/create-admin.js and rotate NEXTAUTH_SECRET to end existing sessions.
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const KNOWN_DEFAULT_PASSWORDS = ["admin123"];

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    throw new Error("Usage: node scripts/check-user.js <email>");
  }

  const prisma = new PrismaClient();

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, createdAt: true, password: true },
    });

    if (!user) {
      console.log(`No account found for ${email}.`);
      return;
    }

    let usesDefault = false;
    if (user.password) {
      for (const candidate of KNOWN_DEFAULT_PASSWORDS) {
        if (await bcrypt.compare(candidate, user.password)) {
          usesDefault = true;
          break;
        }
      }
    }

    console.log(`Account: ${user.email} (id ${user.id})`);
    console.log(`Role: ${user.role}`);
    console.log(`Created: ${user.createdAt.toISOString()}`);
    console.log(`Has a password: ${user.password ? "yes" : "no"}`);
    console.log(`Uses a known default password: ${usesDefault ? "YES - reset it now" : "no"}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Check failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
