import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getAdminPost } from "@/lib/posts";
import { Editor } from "@/components/admin/editor";

export const dynamic = "force-dynamic";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const post = await getAdminPost(id);
  if (!post) notFound();

  return <Editor post={post} />;
}
