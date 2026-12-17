import { useQuery } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import { useAuth } from "@/providers/AuthProvider";
import { profilePhotoRefresh } from "@/hooks/profile/useProfilePhoto";

export type Role = "SUPER_ADMIN" | "ADMIN" | "HR" | "MANAGER" | "EMPLOYEE";
export type Me = {
  id: string;
  email: string;
  role: Role;
  employee: { id: string; firstName: string; lastName: string; fullName: string; profilePhotoUrl: string | null } | null;
};

export function useMe() {
  const { firebaseUser } = useAuth();

  return useQuery({
    ...profilePhotoRefresh,
    queryKey: ["me", firebaseUser?.uid],
    enabled: !!firebaseUser,
    queryFn: async () => {
      const data = await gqlRequest<{ me: Me }>(`query { me { id email role employee { id firstName lastName fullName profilePhotoUrl } } }`);
      return data.me;
    },
  });
}
