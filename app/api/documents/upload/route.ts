import { badRequest, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { createDocument } from "@/lib/documents";
import { ALLOWED_EXTENSIONS_LABEL } from "@/lib/constants";
import {
  assertAllowedFile,
  assertContentFits,
  textToHtml,
  titleFromFilename,
} from "@/lib/upload";

/** Creates a document from an uploaded .txt or .md file. The file itself is not stored. */
export async function POST(request: Request) {
  return route(async () => {
    const user = await requireUser(request);

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw badRequest("Expected a file upload.");
    }

    const file = form.get("file");
    if (!(file instanceof File) || file.name === "") {
      throw badRequest(
        `Choose a file to upload. Only ${ALLOWED_EXTENSIONS_LABEL} files are supported.`
      );
    }

    assertAllowedFile(file.name, file.size);

    const content = textToHtml(await file.text());
    assertContentFits(content);

    const document = await createDocument(user.id, {
      title: titleFromFilename(file.name),
      content,
    });
    return Response.json({ document }, { status: 201 });
  });
}
