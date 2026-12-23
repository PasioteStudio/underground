const postgres = require("@prisma/orm-postgres/runtime").default;
const { contractFromJson } = require("@prisma/orm-postgres/static");
const contractJson = require("../prisma/generated/contract.json");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set to connect to PostgreSQL");
}

const contract = contractFromJson(contractJson);
const db = postgres({ contract, url: process.env.DATABASE_URL });

async function connectDatabase() {
  await db.connect();
  console.log("Connected to database");
}

module.exports = { db, connectDatabase };