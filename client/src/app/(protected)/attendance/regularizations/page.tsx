import RegularizationQueue from "@/components/attendance/RegularizationQueue";

export default async function RegularizationQueuePage({ searchParams }: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return <RegularizationQueue key={status} initialStatus={status === "CANCELLED" ? "CANCELLED" : "PENDING"} />;
}
