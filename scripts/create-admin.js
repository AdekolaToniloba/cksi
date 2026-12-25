// scripts/create-admin.js
//
// Creates an admin account, or resets an existing account's password and
// promotes it to ADMIN. Credentials come only from the environment:
//
//   ADMIN_EMAIL=you@example.org ADMIN_NAME="Jane Doe" ADMIN_PASSWORD='...' \
//     node scripts/create-admin.js
//
// The password must be at least 12 characters. Nothing secret is printed.
// Existing JWT sessions stay valid until they expire; rotate NEXTAUTH_SECRET
// to sign everyone out immediately after a credential reset.
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const MIN_PASSWORD_LENGTH = 12;
const KNOWN_WEAK_PASSWORDS = new Set(["admin123", "password", "changeme"]);

function readConfig() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.ADMIN_NAME?.trim() || null;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set ADMIN_EMAIL to a valid email address.");
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Set ADMIN_PASSWORD to at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  if (KNOWN_WEAK_PASSWORDS.has(password.toLowerCase())) {
    throw new Error("ADMIN_PASSWORD is a known default password. Choose another.");
  }

  return { email, name, password };
}

async function main() {
  const { email, name, password } = readConfig();
  const prisma = new PrismaClient();

  try {
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.upsert({
      where: { email },
      update: { password: hashedPassword, role: "ADMIN", ...(name ? { name } : {}) },
      create: { email, name, password: hashedPassword, role: "ADMIN" },
      select: { id: true, email: true },
    });

    console.log(`Admin account ready: ${user.email} (id ${user.id})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Failed to create admin:", error instanceof Error ? error.message : error);
  process.exit(1);
});
