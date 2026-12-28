export type HolidayArt = {
  src: string;
  background: string;
  foreground: string;
};

const HOLIDAY_ART: Array<{ matches: string[]; art: HolidayArt }> = [
  {
    matches: ["christmas"],
    art: {
      src: "/holidays/art/christmas.png",
      background: "#EB3C3C",
      foreground: "#FFFFFF",
    },
  },
  {
    matches: ["guru nanak", "gurunanak"],
    art: {
      src: "/holidays/art/guru-nanak-jayanti.png",
      background: "#0A1D2C",
      foreground: "#B399FF",
    },
  },
  {
    matches: ["dussehra", "dashera", "vijayadashami"],
    art: {
      src: "/holidays/art/dussehra.png",
      background: "#FF6464",
      foreground: "#FFFFFF",
    },
  },
  {
    matches: ["gandhi", "mahatma"],
    art: {
      src: "/holidays/art/mahatma-gandhi-jayanti.png",
      background: "#FFFFFF",
      foreground: "#B399FF",
    },
  },
  {
    matches: ["ganesh", "ganpati"],
    art: {
      src: "/holidays/art/ganesh-chaturthi.png",
      background: "#F45170",
      foreground: "#FFFFFF",
    },
  },
  {
    matches: ["raksha", "rakhi"],
    art: {
      src: "/holidays/art/raksha-bandhan.png",
      background: "#7E56A7",
      foreground: "#FFFFFF",
    },
  },
  {
    matches: ["govardhan"],
    art: {
      src: "/holidays/art/govardhan-puja.png",
      background: "#0A1D2C",
      foreground: "#B399FF",
    },
  },
];

export function getHolidayArt(name: string): HolidayArt | null {
  const normalized = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return HOLIDAY_ART.find(({ matches }) =>
    matches.some((match) => normalized.includes(match)),
  )?.art ?? null;
}
