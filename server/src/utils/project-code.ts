type ExistingProject = { code: string; clientName: string | null };

const CODE_PATTERN = /^CA-([A-Z0-9]{2})-(\d{4,})-PC(\d{2,})$/;
const DEFAULT_CLIENT = "internal projects";

const clientKey = (name: string | null) => (name?.trim() || "Internal Projects").toLocaleLowerCase("en-US");

function deriveClientCode(name: string | null) {
  const key = clientKey(name);
  if (key === DEFAULT_CLIENT) return "IN";

  const words = key
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .match(/[A-Z0-9]+/g) ?? [];
  const code = words.length > 1 ? words.map((word) => word[0]).join("").slice(0, 2) : words[0]?.slice(0, 2);
  return code?.length === 2 ? code : "CL";
}

export function nextProjectCode(projects: ExistingProject[], clientName: string | null) {
  const parsed = projects.flatMap((project) => {
    const match = CODE_PATTERN.exec(project.code);
    return match
      ? [{
          clientCode: match[1],
          clientNumber: Number(match[2]),
          projectNumber: Number(match[3]),
          clientName: project.clientName,
        }]
      : [];
  });
  const key = clientKey(clientName);
  const existingClient = parsed.find((project) => clientKey(project.clientName) === key);
  const isInternal = key === DEFAULT_CLIENT;
  const clientCode = existingClient?.clientCode ?? deriveClientCode(clientName);
  const clientNumber = existingClient?.clientNumber
    ?? (isInternal ? 1 : parsed.reduce((max, project) => Math.max(max, project.clientNumber), 0) + 1);
  const projectNumber = parsed
    .filter((project) => project.clientCode === clientCode && project.clientNumber === clientNumber)
    .reduce((max, project) => Math.max(max, project.projectNumber), 0) + 1;

  return `CA-${clientCode}-${String(clientNumber).padStart(4, "0")}-PC${String(projectNumber).padStart(2, "0")}`;
}
