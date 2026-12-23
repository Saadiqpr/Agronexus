import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const password = process.env.DEMO_PASSWORD;
  if (!password) throw new Error("DEMO_PASSWORD is required to seed demo accounts");
  const passwordHash = await bcrypt.hash(password, 12);

  const users = [
    ["admin@agronexus.test", "ADMIN", "System Administrator"],
    ["farmer@agronexus.test", "FARMER", "Ahmed Khan"],
    ["farmer2@agronexus.test", "FARMER", "Fatima Malik"],
    ["farmer3@agronexus.test", "FARMER", "Muhammad Raza"],
    ["buyer@agronexus.test", "BUYER", "Ayesha Noor"],
    ["buyer2@agronexus.test", "BUYER", "Hamza Ali"],
    ["buyer3@agronexus.test", "BUYER", "Zainab Shah"],
    ["expert@agronexus.test", "EXPERT", "Dr. Sara Qureshi"],
    ["expert2@agronexus.test", "EXPERT", "Dr. Bilal Hussain"],
  ] as const;

  for (const [email, role, fullName] of users) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        role,
        status: "ACTIVE",
        profile: { create: { fullName, city: role === "BUYER" ? "Lahore" : "Faisalabad" } },
        ...(role === "EXPERT"
          ? { expertProfile: { create: { specialization: "Crop Protection", verificationStatus: "VERIFIED" } } }
          : {}),
      },
    });
  }

  for (const name of ["Crops", "Seeds", "Fertilizers", "Farm Equipment", "Fresh Produce"]) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name, slug: name.toLowerCase().replaceAll(" ", "-") },
    });
  }

  const farmer = await prisma.user.findUnique({ where: { email: "farmer@agronexus.test" } });
  if (farmer) {
    const farm = await prisma.farm.upsert({
      where: { id: "demo-farm-multan" },
      update: {},
      create: {
        id: "demo-farm-multan",
        ownerId: farmer.id,
        name: "Chenab Agriculture Farm",
        city: "Multan",
        province: "Punjab",
        areaDecimal: 12.5,
        areaUnit: "ACRES",
      },
    });
    for (const [name, status] of [["Wheat", "GROWING"], ["Cotton", "SOWN"], ["Mango", "HARVESTED"]] as const) {
      await prisma.crop.upsert({
        where: { id: `demo-crop-${name.toLowerCase()}` },
        update: {},
        create: {
          id: `demo-crop-${name.toLowerCase()}`,
          farmId: farm.id,
          name,
          status,
          sowingDate: new Date("2025-11-01T00:00:00Z"),
        },
      });
    }
  }

  for (const record of [
    ["Wheat", "Multan", 85],
    ["Rice", "Faisalabad", 155],
    ["Cotton", "Bahawalpur", 340],
    ["Mango", "Lahore", 220],
    ["Sugarcane", "Faisalabad", 32],
    ["Maize", "Lahore", 78],
  ] as const) {
    await prisma.marketPrice.upsert({
      where: { id: `demo-price-${record[0].toLowerCase()}-${record[1].toLowerCase()}` },
      update: { pricePkrPerKg: record[2], observedAt: new Date() },
      create: {
        id: `demo-price-${record[0].toLowerCase()}-${record[1].toLowerCase()}`,
        commodity: record[0],
        city: record[1],
        pricePkrPerKg: record[2],
        source: "Development demonstration record",
        observedAt: new Date(),
      },
    });
  }
  console.log("Seed completed. Demo account passwords are supplied through DEMO_PASSWORD.");
}

main().finally(() => prisma.$disconnect());

