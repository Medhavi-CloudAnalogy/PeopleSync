"use client";

import { Button } from "@/components/ui/button";
import { useSetOrganizationUnitActive } from "@/hooks/organization/useOrganization";

export default function OrganizationLifecycleButton({
  entity,
  id,
  isActive,
}: {
  entity: "Department" | "Designation" | "Location" | "Team" | "CostCentre" | "BusinessUnit";
  id: string;
  isActive: boolean;
}) {
  const mutation = useSetOrganizationUnitActive();
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={mutation.isPending}
        onClick={() => {
          const action = isActive ? "deactivate" : "reactivate";
          if (window.confirm(`Are you sure you want to ${action} this ${entity.toLowerCase()}?`)) {
            mutation.mutate({ entity, id, isActive: !isActive });
          }
        }}
      >
        {mutation.isPending ? "Saving..." : isActive ? "Deactivate" : "Reactivate"}
      </Button>
      {mutation.isError && <span role="alert" className="max-w-48 text-xs text-destructive">{mutation.error.message}</span>}
    </span>
  );
}
