// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const MIN_PASSWORD_LENGTH = 12;

// Development/test seeding only. Admin credentials must be supplied explicitly:
//   SEED_ADMIN_EMAIL=dev@example.test SEED_ADMIN_PASSWORD='...' npx tsx prisma/seed.ts
function readSeedAdmin() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed sample data with NODE_ENV=production.");
  }

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters).`
    );
  }

  return { email, password };
}

async function main() {
  const { email, password } = readSeedAdmin();
  const hashedPassword = await bcrypt.hash(password, 12);

  const adminUser = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Admin User",
      password: hashedPassword,
      role: "ADMIN",
    },
    select: { id: true, email: true },
  });

  console.log(`Seeded admin: ${adminUser.email}`);

  // Create sample blog post
  const blogPost = await prisma.blogPost.create({
    data: {
      title: "Welcome to CKSI",
      slug: "welcome-to-cksi",
      excerpt:
        "Learn about our mission to empower communities through education and healthcare.",
      content: "This is the full content of the blog post...",
      category: "News",
      tags: ["welcome", "introduction"],
      status: "PUBLISHED",
      authorId: adminUser.id,
      publishedAt: new Date(),
    },
  });

  console.log(`Seeded blog post: ${blogPost.slug}`);

  // Create sample program
  const program = await prisma.program.create({
    data: {
      title: "Education for All",
      slug: "education-for-all",
      description: "Providing quality education to underserved communities",
      category: "Education",
      beneficiaries: "500+ children",
      location: "Lagos State",
      duration: "Ongoing",
      startDate: new Date("2024-01-01"),
      status: "ACTIVE",
      progress: 75,
      goal: "Educate 1000 children by 2026",
      achievements: ["Built 3 schools", "Trained 50 teachers"],
    },
  });

  console.log(`Seeded program: ${program.slug}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
