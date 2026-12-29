import { describe, expect, it } from "vitest";

import { getAttachmentHeader } from "@/lib/content-disposition";

describe("getAttachmentHeader", () => {
  it.each([
    ["Report.pdf", "attachment; filename=\"Report.pdf\"; filename*=UTF-8''Report.pdf"],
    ["Größe (1).txt", "attachment; filename=\"Gr__e (1).txt\"; filename*=UTF-8''Gr%C3%B6%C3%9Fe%20%281%29.txt"],
  ])("sends %s as a download", (fileName, expected) => {
    expect(getAttachmentHeader(fileName)).toBe(expected);
  });

  it("can't be used to add parameters or headers", () => {
    const header = getAttachmentHeader('a"; filename="evil.html\r\nX-Evil: 1');

    expect(header).not.toMatch(/[\r\n]/);
    expect(header.match(/"/g)).toHaveLength(2);
  });

  it("only uses characters that are allowed in a header", () => {
    // A lone surrogate, which `encodeURIComponent` alone would throw on.
    expect(getAttachmentHeader("📄\ud800.pdf")).toMatch(/^[\x20-\x7e]+$/);
  });
});
