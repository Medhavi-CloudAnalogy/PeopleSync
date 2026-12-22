import "dotenv/config";
import { z } from "zod";

const optionalS3Setting = z.string().trim().transform((value) => value || undefined).optional();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.string().url().default("http://localhost:3000"),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(1),
  DATABASE_URL: z.string().startsWith("postgres"),
  DATABASE_DIRECT_URL: z.string().startsWith("postgres").optional(),
  COMPANY_NAME: z.string().min(1).default("PeopleSync"),
  PROJECT_MEMBERSHIP_NOTIFICATIONS: z.enum(["true", "false"]).default("false"),

  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.string().email(),
  FIREBASE_PRIVATE_KEY: z.string().min(1),

  BANK_ENCRYPTION_KEY: z
    .string()
    .refine((v) => Buffer.from(v, "base64").length === 32, {
      message: "must be base64 that decodes to exactly 32 bytes",
    }),
  IDENTITY_DOCUMENT_S3_BUCKET: optionalS3Setting,
  IDENTITY_DOCUMENT_S3_REGION: optionalS3Setting,

  // seed-only
  SUPER_ADMIN_EMAIL: z.string().email().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const e = parsed.data;

const config = {
  env: e.NODE_ENV,

  server: {
    port: e.PORT,
    clientUrl: e.CLIENT_URL,
    trustProxyHops: e.TRUST_PROXY_HOPS,
  },

  database: {
    url: e.DATABASE_URL,
    directUrl: e.DATABASE_DIRECT_URL,
  },

  superAdmin: {
    email: e.SUPER_ADMIN_EMAIL,
  },

  firebase: {
    projectId: e.FIREBASE_PROJECT_ID,
    clientEmail: e.FIREBASE_CLIENT_EMAIL,
    privateKey: e.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
  },

  company: {
    name: e.COMPANY_NAME,
  },

  projectMembershipNotifications: e.PROJECT_MEMBERSHIP_NOTIFICATIONS === "true",

  bankEncryptionKey: e.BANK_ENCRYPTION_KEY,

  documentStorage: {
    bucket: e.IDENTITY_DOCUMENT_S3_BUCKET,
    region: e.IDENTITY_DOCUMENT_S3_REGION,
  },
};

export default config;
