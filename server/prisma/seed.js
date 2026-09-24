require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL;
  if (!email) throw new Error("SUPER_ADMIN_EMAIL is not set");

  const existing = await prisma.company.findFirst();
  if (!existing) {
    await prisma.company.create({
      data: { name: process.env.COMPANY_NAME || "PeopleSync" },
    });
  }
  await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: {},
    create: { email: email.toLowerCase(), role: "SUPER_ADMIN" },
  });

  console.log(`Super Admin ready: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());