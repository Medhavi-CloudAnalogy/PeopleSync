import RoleRoute from "@/components/auth/RoleRoute";
import { HR_ROLES } from "@/lib/roles";
import NewEmployeeForm from "./NewEmployeeForm";

export default function NewEmployeePage() {
  return (
    <RoleRoute allow={HR_ROLES}>
      <NewEmployeeForm />
    </RoleRoute>
  );
}