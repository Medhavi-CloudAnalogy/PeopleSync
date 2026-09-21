require("dotenv").config();

const config = {
  env: process.env.NODE_ENV || "development",

  server: {
    port: Number(process.env.PORT) || 4000,
    clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  },

  database: {
    url: process.env.DATABASE_URL,
  },
};

module.exports = config;