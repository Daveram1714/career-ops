import { notFound } from "next/navigation";
import Dashboard from "../page";

const sections: Record<string, string> = {
  "discover-jobs": "Discover jobs",
  applications: "Applications",
  companies: "Companies",
  profile: "My profile",
};

export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  const view = sections[section];
  if (!view) notFound();
  return <Dashboard view={view} />;
}
