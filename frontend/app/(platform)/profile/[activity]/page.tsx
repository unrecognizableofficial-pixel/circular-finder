import { notFound } from "next/navigation";
import ProfileActivityPage from "@/components/profile-activity-page";
import { isProfileActivitySlug, profileActivityPages } from "@/lib/profile-activity";

export function generateStaticParams() {
  return Object.keys(profileActivityPages).map((activity) => ({ activity }));
}

export default async function ProfileActivityRoute({ params }: { params: Promise<{ activity: string }> }) {
  const { activity } = await params;
  if (!isProfileActivitySlug(activity)) notFound();

  return <ProfileActivityPage activity={activity} />;
}
