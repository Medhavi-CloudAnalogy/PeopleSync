import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type Location = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  isActive: boolean;
  employeeCount: number;
};
export type LocationPage = { items: Location[]; total: number; page: number; pageSize: number };
type Params = { page?: number; pageSize?: number; search?: string; isActive?: boolean; sort?: string };

export function useLocations(params: Params = {}) {
  return useQuery({
    queryKey: ["locations", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ locations: LocationPage }>(
        `query ($page: Int, $pageSize: Int, $search: String, $isActive: Boolean, $sort: String) {
          locations(page: $page, pageSize: $pageSize, search: $search, isActive: $isActive, sort: $sort) {
            total page pageSize
            items { id name address city country isActive employeeCount }
          }
        }`,
        params
      );
      return data.locations;
    },
  });
}

export function useCreateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { name: string; address?: string; city?: string; country?: string }) =>
      gqlRequest<{ createLocation: Location }>(
        `mutation ($name: String!, $address: String, $city: String, $country: String) {
          createLocation(name: $name, address: $address, city: $city, country: $country) {
            id name address city country isActive employeeCount
          }
        }`,
        vars
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["locations"] }),
  });
}

export function useUpdateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; name: string; address?: string; city?: string; country?: string }) =>
      gqlRequest<{ updateLocation: Location }>(
        `mutation ($id: ID!, $name: String!, $address: String, $city: String, $country: String) {
          updateLocation(id: $id, name: $name, address: $address, city: $city, country: $country) {
            id name address city country isActive employeeCount
          }
        }`,
        vars
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["locations"] }),
  });
}