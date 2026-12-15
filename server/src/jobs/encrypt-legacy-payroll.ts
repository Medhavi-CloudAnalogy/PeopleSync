import prisma from "../config/prisma";
import { encrypt, last4 } from "../utils/crypto";

type PayrollIdentifierField = {
  plain: "pfNumber" | "uan" | "esiNumber";
  cipher: "pfNumberCipher" | "uanCipher" | "esiNumberCipher";
  suffix: "pfNumberLast4" | "uanLast4" | "esiNumberLast4";
};

const fields: PayrollIdentifierField[] = [
  { plain: "pfNumber", cipher: "pfNumberCipher", suffix: "pfNumberLast4" },
  { plain: "uan", cipher: "uanCipher", suffix: "uanLast4" },
  { plain: "esiNumber", cipher: "esiNumberCipher", suffix: "esiNumberLast4" },
];

async function encryptLegacyPayrollIdentifiers() {
  let migratedValues = 0;

  while (true) {
    const profiles = await prisma.payrollProfile.findMany({
      where: {
        OR: fields.map(({ plain, cipher }) => ({
          [plain]: { not: null },
          [cipher]: null,
        })),
      },
      select: {
        id: true,
        pfNumber: true,
        pfNumberCipher: true,
        uan: true,
        uanCipher: true,
        esiNumber: true,
        esiNumberCipher: true,
      },
      take: 100,
    });

    if (profiles.length === 0) break;

    for (const profile of profiles) {
      const data: Record<string, string | null> = {};
      const conditions: Record<string, string | null> = { id: profile.id };
      let valueCount = 0;

      for (const field of fields) {
        const value = profile[field.plain];
        if (value === null || profile[field.cipher] !== null) continue;

        data[field.plain] = null;
        const normalized = value.trim();
        data[field.cipher] = normalized ? encrypt(normalized) : null;
        data[field.suffix] = normalized ? last4(normalized) : null;
        conditions[field.plain] = value;
        conditions[field.cipher] = null;
        valueCount += 1;
      }

      if (valueCount === 0) continue;
      const result = await prisma.payrollProfile.updateMany({
        where: conditions,
        data,
      });
      migratedValues += result.count * valueCount;
    }
  }

  console.info(`Encrypted ${migratedValues} legacy payroll identifier value(s).`);
}

encryptLegacyPayrollIdentifiers()
  .catch((error: unknown) => {
    console.error("Payroll identifier encryption failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
