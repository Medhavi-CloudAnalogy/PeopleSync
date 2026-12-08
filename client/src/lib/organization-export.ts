export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const escape = (value: string | number | null | undefined) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;
  download(filename, rows.map((row) => row.map(escape).join(",")).join("\r\n"), "text/csv;charset=utf-8");
}

export function downloadExcel(filename: string, headings: string[], rows: (string | number | null | undefined)[][]) {
  const cell = (value: string | number | null | undefined) =>
    `<td>${String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</td>`;
  const table = `<table><thead><tr>${headings.map((value) => `<th>${value}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map(cell).join("")}</tr>`).join("")}</tbody></table>`;
  download(filename, table, "application/vnd.ms-excel;charset=utf-8");
}

export function printOrganizationChart() {
  window.print();
}

export function downloadOrganizationSvg(filename: string, rows: { name: string; detail: string; level: number }[]) {
  const height = Math.max(80, rows.length * 56 + 24);
  const nodes = rows.map((row, index) => {
    const x = 24 + row.level * 44;
    const y = 18 + index * 56;
    return `<g><rect x="${x}" y="${y}" width="300" height="44" rx="8" fill="#fff" stroke="#cbd5e1"/><text x="${x + 12}" y="${y + 19}" font-size="13" font-weight="600" fill="#0f172a">${escapeSvg(row.name)}</text><text x="${x + 12}" y="${y + 36}" font-size="11" fill="#64748b">${escapeSvg(row.detail)}</text></g>`;
  }).join("");
  download(filename, `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="${height}" viewBox="0 0 720 ${height}"><rect width="100%" height="100%" fill="#f8fafc"/>${nodes}</svg>`, "image/svg+xml;charset=utf-8");
}

const escapeSvg = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
