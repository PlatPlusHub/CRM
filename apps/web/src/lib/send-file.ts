import { DOCUMENT_MAX_BYTES } from "./crm-forms";

/**
 * What makes two chosen files the same file: the name, the type and every byte. Its date is left out, because a phone may
 * give one file a new date each time it is chosen. A file over the limit is refused anyway, so it is not read.
 */
export async function fileIdentity(file: File) {
  const hash = file.size > DOCUMENT_MAX_BYTES ? new ArrayBuffer(0) : await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return JSON.stringify([file.name, file.type, file.size, ...new Uint8Array(hash)]);
}

/**
 * Sends a document's file from the browser to the one storage path its signed link names. The bucket checks the size and
 * the media type as the file arrives. It answers nothing: a cut connection hides a file that did arrive, so whether it is
 * there is asked of the database (confirmDocumentFile).
 */
export async function sendFile(link: string, file: File) {
  await fetch(link, { method: "PUT", headers: { "content-type": file.type }, body: file }).catch(() => null);
}
