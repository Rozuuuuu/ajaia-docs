import { notFound } from "next/navigation";
import { DocumentEditor } from "@/components/document-editor";

export default async function DocumentPage({
  params,
}: PageProps<"/documents/[id]">) {
  const { id } = await params;
  const documentId = Number(id);
  if (!Number.isInteger(documentId) || documentId <= 0) {
    notFound();
  }
  return <DocumentEditor documentId={documentId} />;
}
