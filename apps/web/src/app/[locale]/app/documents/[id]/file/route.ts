import { notFound } from "next/navigation";
import { NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import { getDocumentFile } from "@/lib/crm";
import { getSession, requireStaff } from "@/lib/dal";

/** How long the signed file link lives: long enough to start the download, short enough not to be worth sharing. */
const LINK_SECONDS = 60;

/**
 * A document's current file: the documents RLS decides whether the caller may read it, then the storage policies decide
 * again when the signed link is made, and the browser is sent to that short-lived link with the original file name.
 * A document whose file never reached storage (an upload stopped after the database write) goes back to the list
 * with a notice instead of an error page.
 */
export async function GET(request: Request, { params }: RouteContext<"/[locale]/app/documents/[id]/file">) {
  const { locale: raw, id } = await params;
  const locale = (routing.locales as readonly string[]).includes(raw) ? raw : routing.defaultLocale;
  await requireStaff(locale);
  const file = await getDocumentFile(id);
  if (!file) notFound();
  const session = await getSession();
  if (!session) notFound();
  const { data, error } = await session.supabase.storage.from("documents").createSignedUrl(file.storage_path, LINK_SECONDS, { download: file.file_name });
  if (error || !data?.signedUrl) return NextResponse.redirect(new URL(`/${locale}/app/documents?file=missing`, request.url), 303);
  return NextResponse.redirect(data.signedUrl, 302);
}
