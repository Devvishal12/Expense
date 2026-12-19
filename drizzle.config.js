const { defineConfig } = require("drizzle-kit");

module.exports = defineConfig({
  dialect: "postgresql",
  tablesFilter: ["budgets", "expenses"],
  schema: "./utils/schema.jsx",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
  out: "./drizzle",
});