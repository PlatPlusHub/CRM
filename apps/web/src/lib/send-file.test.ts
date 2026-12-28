import { expect, it, vi } from "vitest";
import { DOCUMENT_MAX_BYTES } from "./crm-forms";
import { fileIdentity } from "./send-file";

const scan = (bytes: string, name = "scan.pdf", lastModified = 1) => new File([bytes], name, { type: "application/pdf", lastModified });

it("knows a file by its name, type and content, whatever date the phone gives it", async () => {
  const first = await fileIdentity(scan("page one"));
  expect(await fileIdentity(scan("page one", "scan.pdf", 2))).toBe(first);
  for (const other of [scan("page two"), scan("page one", "scan-2.pdf"), new File(["page one"], "scan.pdf", { type: "image/png" })]) expect(await fileIdentity(other)).not.toBe(first);
});

it("does not read a file that is refused for its size", async () => {
  const large = scan("x");
  Object.defineProperty(large, "size", { value: DOCUMENT_MAX_BYTES + 1 });
  const read = vi.spyOn(large, "arrayBuffer");
  await fileIdentity(large);
  expect(read).not.toHaveBeenCalled();
});
