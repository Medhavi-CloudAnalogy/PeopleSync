import "dotenv/config";

const config = {
  env: process.env.NODE_ENV || "development",

  server: {
    port: Number(process.env.PORT) || 4000,
    clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  },

  database: {
    url: process.env.DATABASE_URL,
  },
  superAdmin: {
    email: process.env.SUPER_ADMIN_EMAIL,
  },

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
      : undefined,
  },
  company: {
    name: process.env.COMPANY_NAME || "PeopleSync",
  },
  bankEncryptionKey: process.env.BANK_ENCRYPTION_KEY,

};

export default config;