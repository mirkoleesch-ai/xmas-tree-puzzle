import { TreeExperience } from "@/components/TreeExperience";
import { fetchLiveTreeStats } from "@/lib/liveStats";

export const revalidate = 15;

export default async function HomePage() {
  const initialStats = await fetchLiveTreeStats();
  return <TreeExperience initialStats={initialStats} />;
}
