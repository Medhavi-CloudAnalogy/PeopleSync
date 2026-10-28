import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Pagination from "@/components/common/Pagination";

const renderPager = (props: Partial<React.ComponentProps<typeof Pagination>> = {}) => {
  const onPage = vi.fn();
  const onPageSize = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Pagination page={2} pageSize={10} total={35} onPage={onPage} onPageSize={onPageSize} {...props} />
    </QueryClientProvider>,
  );
  return { onPage, onPageSize };
};

describe("Pagination", () => {
  it("shows the visible range and page count", () => {
    renderPager();
    expect(screen.getByText("11–20")).toBeInTheDocument();
    expect(screen.getByText("35")).toBeInTheDocument();
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
  });

  it("shows 0–0 for an empty list", () => {
    renderPager({ page: 1, total: 0 });
    expect(screen.getByText("0–0")).toBeInTheDocument();
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
  });

  it("moves between pages", async () => {
    const { onPage } = renderPager();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPage).toHaveBeenNthCalledWith(1, 3);
    expect(onPage).toHaveBeenNthCalledWith(2, 1);
  });

  it("disables the buttons at both ends", () => {
    renderPager({ page: 1 });
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    renderPager({ page: 4 });
    expect(screen.getAllByRole("button", { name: "Next" })[1]).toBeDisabled();
  });

  it("reports a numeric page size", async () => {
    const { onPageSize } = renderPager();
    await userEvent.selectOptions(screen.getByLabelText("Rows per page"), "25");
    expect(onPageSize).toHaveBeenCalledWith(25);
  });

  it("hides the page-size picker when not wanted", () => {
    renderPager({ onPageSize: undefined });
    expect(screen.queryByLabelText("Rows per page")).not.toBeInTheDocument();
  });
});
