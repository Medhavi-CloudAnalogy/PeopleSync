import { redirect } from "next/navigation";

export default function MyFinancesIndexPage() {
  redirect("/my-finances/summary");
}
