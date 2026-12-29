import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  NoSuchKey,
  NotFound,
  S3Client,
} from "@aws-sdk/client-s3";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createUploadUrl,
  deleteAllUserFiles,
  deleteStoredFile,
  getStoredFile,
  getStoredFileInfo,
} from "@/lib/r2";

const BUCKET = "test-bucket";
// Every request goes through here, so nothing reaches R2. Signing a URL sends no request.
const send = vi.spyOn(S3Client.prototype, "send") as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubEnv("R2_ACCOUNT_ID", "account");
  vi.stubEnv("R2_ACCESS_KEY_ID", "access-key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
  vi.stubEnv("R2_BUCKET_NAME", BUCKET);
  send.mockImplementation(() => Promise.reject(new Error("Unexpected request")));
});

describe("createUploadUrl", () => {
  it("signs the key, type and size, without a checksum of the missing file", async () => {
    const url = new URL(
      await createUploadUrl("user1/a.png", { contentType: "image/png", size: 100 }),
    );

    expect(`${url.hostname}${url.pathname}`).toBe(
      `${BUCKET}.account.r2.cloudflarestorage.com/user1/a.png`,
    );
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.search).not.toMatch(/checksum/i);
  });
});

describe("getStoredFileInfo", () => {
  it("returns the type and size R2 reports", async () => {
    send.mockResolvedValue({ ContentType: "image/png", ContentLength: 100 });

    expect(await getStoredFileInfo("user1/a.png")).toEqual({ contentType: "image/png", size: 100 });
    const command = send.mock.calls[0][0];
    expect(command).toBeInstanceOf(HeadObjectCommand);
    expect(command.input).toEqual({ Bucket: BUCKET, Key: "user1/a.png" });
  });

  it("returns null for a missing file and passes other errors on", async () => {
    send.mockRejectedValueOnce(new NotFound({ message: "Not found", $metadata: {} }));
    expect(await getStoredFileInfo("user1/a.png")).toBeNull();

    send.mockRejectedValueOnce(new Error("storage down"));
    await expect(getStoredFileInfo("user1/a.png")).rejects.toThrow("storage down");
  });
});

describe("getStoredFile", () => {
  it("returns the file as a stream", async () => {
    const body = new ReadableStream();
    send.mockResolvedValue({
      Body: { transformToWebStream: () => body },
      ContentType: "image/png",
      ContentLength: 100,
    });

    expect(await getStoredFile("user1/a.png")).toEqual({
      body,
      contentType: "image/png",
      size: 100,
    });
  });

  it("returns null for a missing file and passes other errors on", async () => {
    send.mockRejectedValueOnce(new NoSuchKey({ message: "No such key", $metadata: {} }));
    expect(await getStoredFile("user1/a.png")).toBeNull();

    send.mockRejectedValueOnce(new Error("storage down"));
    await expect(getStoredFile("user1/a.png")).rejects.toThrow("storage down");
  });
});

describe("deleteStoredFile", () => {
  it("deletes only that file", async () => {
    send.mockResolvedValue({});

    await deleteStoredFile("user1/a.png");

    expect(send).toHaveBeenCalledOnce();
    const command = send.mock.calls[0][0];
    expect(command).toBeInstanceOf(DeleteObjectCommand);
    expect(command.input).toEqual({ Bucket: BUCKET, Key: "user1/a.png" });
  });
});

describe("deleteAllUserFiles", () => {
  it("deletes every page of the user's own files", async () => {
    send
      .mockResolvedValueOnce({ Contents: [{ Key: "user1/a.png" }], NextContinuationToken: "next" })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ Contents: [{ Key: "user1/b.pdf" }] })
      .mockResolvedValueOnce({});

    await deleteAllUserFiles("user1");

    const commands = send.mock.calls.map(([command]) => command);
    const lists = commands.filter((command) => command instanceof ListObjectsV2Command);
    expect(lists.map(({ input }) => input)).toEqual([
      // With the slash, so "user1" doesn't match the files of "user10".
      { Bucket: BUCKET, Prefix: "user1/", ContinuationToken: undefined },
      { Bucket: BUCKET, Prefix: "user1/", ContinuationToken: "next" },
    ]);
    const deletes = commands.filter((command) => command instanceof DeleteObjectsCommand);
    expect(deletes.map(({ input }) => input.Delete?.Objects)).toEqual([
      [{ Key: "user1/a.png" }],
      [{ Key: "user1/b.pdf" }],
    ]);
  });

  it("sends no delete request when there are no files", async () => {
    send.mockResolvedValue({});

    await deleteAllUserFiles("user1");

    expect(send).toHaveBeenCalledOnce();
  });

  it("reports files that R2 couldn't delete", async () => {
    send
      .mockResolvedValueOnce({ Contents: [{ Key: "user1/a.png" }] })
      .mockResolvedValueOnce({ Errors: [{ Key: "user1/a.png", Code: "InternalError" }] });

    await expect(deleteAllUserFiles("user1")).rejects.toThrow("1 files could not be deleted");
  });
});
