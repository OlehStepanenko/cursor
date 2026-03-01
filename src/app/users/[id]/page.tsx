import UserPage from "@/pages/user/ui/user-page";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function UserPageRoute({ params }: PageProps) {
  const { id } = await params;
  return <UserPage userId={id} />;
}
