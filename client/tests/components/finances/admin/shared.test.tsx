import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog, FormError, LinesEditor, filledRows, rowsTotal, type LineRow } from "@/components/finances/admin/shared";

describe("rowsTotal", () => {
  it("sums amounts, ignoring blanks and junk", () => {
    expect(rowsTotal([{ name: "a", amount: "10.5" }, { name: "b", amount: "" }, { name: "c", amount: "abc" }, { name: "d", amount: "4.5" }])).toBe(15);
  });
  it("removes floating point noise", () => {
    expect(rowsTotal([{ name: "a", amount: "0.1" }, { name: "b", amount: "0.2" }])).toBe(0.3);
  });
  it("is zero for no rows", () => expect(rowsTotal([])).toBe(0));
});

describe("filledRows", () => {
  it("keeps only rows that have an amount", () => {
    const rows: LineRow[] = [
      { name: "", amount: "" },
      { name: "  ", amount: " " },
      { name: "Basic", amount: "" }, // an unfilled template row
      { name: "", amount: "5" }, // kept so the server can reject the missing name
      { name: "HRA", amount: "7" },
      { name: "Zero", amount: "0" },
    ];
    expect(filledRows(rows)).toEqual([rows[3], rows[4], rows[5]]);
  });
});

describe("FormError", () => {
  it("renders nothing without an error", () => {
    const { container } = render(<FormError error={null} />);
    expect(container).toBeEmptyDOMElement();
  });
  it("shows an Error's message", () => {
    render(<FormError error={new Error("Invalid PAN")} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid PAN");
  });
  it("falls back to a generic message", () => {
    render(<FormError error="weird" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong.");
  });
});

describe("LinesEditor", () => {
  function Harness({ initial }: { initial: LineRow[] }) {
    const [rows, setRows] = useState(initial);
    return (
      <>
        <LinesEditor label="Earnings" rows={rows} onChange={setRows} amountLabel="Amount" addLabel="Add earning" />
        <output data-testid="rows">{JSON.stringify(rows)}</output>
      </>
    );
  }
  const rowsOut = () => JSON.parse(screen.getByTestId("rows").textContent!) as LineRow[];

  it("edits a row's name and amount", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ name: "", amount: "" }]} />);
    await user.type(screen.getByLabelText("Earnings name 1"), "Basic");
    await user.type(screen.getByLabelText("Earnings amount 1"), "1500.5");
    expect(rowsOut()).toEqual([{ name: "Basic", amount: "1500.5" }]);
  });

  it("adds a blank row", async () => {
    render(<Harness initial={[{ name: "Basic", amount: "1" }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Add earning" }));
    expect(rowsOut()).toEqual([{ name: "Basic", amount: "1" }, { name: "", amount: "" }]);
  });

  it("removes only the chosen row", async () => {
    render(<Harness initial={[{ name: "A", amount: "1" }, { name: "B", amount: "2" }, { name: "C", amount: "3" }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Earnings row 2" }));
    expect(rowsOut().map((r) => r.name)).toEqual(["A", "C"]);
  });
});

describe("ConfirmDialog", () => {
  const base = { title: "Delete it", description: "Really?", confirmLabel: "Yes, delete", pending: false };

  it("confirms and cancels", async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<ConfirmDialog {...base} open onOpenChange={onOpenChange} onConfirm={onConfirm} />);
    expect(screen.getByText("Really?")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("disables confirm while pending and shows an error", () => {
    render(<ConfirmDialog {...base} open pending error={new Error("nope")} onOpenChange={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Working..." })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("nope");
  });

  it("renders nothing when closed", () => {
    render(<ConfirmDialog {...base} open={false} onOpenChange={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.queryByText("Really?")).not.toBeInTheDocument();
  });
});
