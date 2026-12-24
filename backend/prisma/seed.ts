import bcrypt from "bcryptjs";
import { Prisma, PrismaClient } from "@prisma/client";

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

  await prisma.expertProfile.updateMany({where:{userId:{in:(await prisma.user.findMany({where:{role:"EXPERT"},select:{id:true}})).map(u=>u.id)}},data:{qualifications:"MSc Agriculture; Plant Protection certification",biography:"Experienced Pakistani agricultural consultant focused on practical crop management and farmer support.",city:"Faisalabad",availability:"By appointment"}});

  const communityUsers=await prisma.user.findMany({where:{role:{in:["FARMER","EXPERT"]}},take:4});
  for(let i=0;i<3;i++){
    const author=communityUsers[i%communityUsers.length];
    await prisma.post.upsert({where:{id:`demo-community-post-${i+1}`},update:{},create:{id:`demo-community-post-${i+1}`,authorId:author.id,title:["Managing wheat disease after rain","Improving irrigation scheduling","Market outlook for this season"][i],body:["Share field observations and practical identification tips.","What irrigation intervals work best in current conditions?","Discuss local market trends and post-harvest planning."][i],category:["Disease and Pests","Irrigation","Market Discussion"][i],hidden:false}});
  }

  for (const name of ["Crops", "Seeds", "Fertilizers", "Farm Equipment", "Fresh Produce"]) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name, slug: name.toLowerCase().replaceAll(" ", "-") },
    });
  }

  const productListings = [
    ["Premium Basmati Rice","Faisalabad","Punjab",155,500,"KG","Fresh Produce"],
    ["Punjab Wheat","Lahore","Punjab",85,1000,"KG","Crops"],
    ["Multan Chaunsa Mango","Multan","Punjab",220,300,"KG","Fresh Produce"],
    ["Sindhri Mango","Mirpur Khas","Sindh",180,250,"KG","Fresh Produce"],
    ["Fresh Potatoes","Okara","Punjab",95,800,"KG","Fresh Produce"],
    ["Red Onions","Sukkur","Sindh",110,600,"KG","Fresh Produce"],
    ["Fresh Tomatoes","Kasur","Punjab",75,400,"KG","Fresh Produce"],
    ["Cotton","Bahawalpur","Punjab",340,250,"KG","Crops"],
    ["Sugarcane","Jhang","Punjab",32,5000,"KG","Crops"],
    ["Yellow Maize","Sahiwal","Punjab",78,1200,"KG","Crops"],
    ["Green Chillies","Hyderabad","Sindh",180,150,"KG","Fresh Produce"],
    ["Garlic","Quetta","Balochistan",420,200,"KG","Fresh Produce"],
    ["Kinnow","Sargodha","Punjab",130,900,"KG","Fresh Produce"],
    ["Chickpeas","Dera Ghazi Khan","Punjab",210,350,"KG","Seeds"],
    ["Mustard Seeds","Rahim Yar Khan","Punjab",240,180,"KG","Seeds"],
  ] as const;
  const sellerEmails = ["farmer@agronexus.test","farmer2@agronexus.test","farmer3@agronexus.test"];
  for (let index = 0; index < productListings.length; index++) {
    const [name, city, province, price, stock, weightUnit, categoryName] = productListings[index];
    const seller = await prisma.user.findUnique({ where: { email: sellerEmails[index % sellerEmails.length] } });
    const category = await prisma.category.findUnique({ where: { name: categoryName } });
    if (!seller || !category) continue;
    const product = await prisma.product.upsert({
      where: { id: `demo-product-${index + 1}` },
      update: { name, city, province, pricePkr: price, stock, weightUnit, active: true, categoryId: category.id },
      create: {
        id: `demo-product-${index + 1}`,
        sellerId: seller.id,
        categoryId: category.id,
        name,
        description: `Locally sourced ${name.toLowerCase()} from ${city}, ${province}. Demonstration listing for AgroNexus.`,
        pricePkr: price,
        stock,
        weightUnit,
        city,
        province,
        active: true,
      },
    });
    const imageCount = await prisma.productImage.count({ where: { productId: product.id } });
    if (!imageCount) await prisma.productImage.create({ data: { productId: product.id, url: "/fields.jpg", altText: name } });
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
  const historical = [
    ["Wheat","Faisalabad",82],["Wheat","Lahore",88],["Rice","Faisalabad",150],["Rice","Lahore",158],
    ["Cotton","Bahawalpur",335],["Mango","Multan",210],["Mango","Lahore",225],["Maize","Sahiwal",75],["Sugarcane","Jhang",31],
  ] as const;
  for (let day=29;day>=0;day--){
    for(let i=0;i<historical.length;i++){
      const [commodity,city,base]=historical[i];
      const observed=new Date();
      observed.setUTCDate(observed.getUTCDate()-day);
      const id=`demo-history-${commodity.toLowerCase()}-${city.toLowerCase().replaceAll(" ","-")}-${day}`;
      await prisma.marketPrice.upsert({where:{id},update:{},create:{id,commodity,city,pricePkrPerKg:new Prisma.Decimal(base+(day%5)*2-i),source:"Development demonstration record",observedAt:observed}});
    }
  }
  console.log("Seed completed. Demo account passwords are supplied through DEMO_PASSWORD.");
}

main().finally(() => prisma.$disconnect());

