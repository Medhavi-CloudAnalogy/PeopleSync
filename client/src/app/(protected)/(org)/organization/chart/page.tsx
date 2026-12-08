import { redirect } from "next/navigation";

export default function OrganizationChartRedirect() {
  redirect("/org/employees/tree");
}
