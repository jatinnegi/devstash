import "server-only";

import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getUserFilePrefix } from "@/lib/file-keys";

const UPLOAD_URL_TTL_SECONDS = 5 * 60;

interface R2 {
  client: S3Client;
  bucket: string;
}

export interface StoredFileInfo {
  contentType: string;
  size: number;
}

export interface StoredFile extends StoredFileInfo {
  body: ReadableStream;
}

let r2: R2 | undefined;

function getR2(): R2 {
  if (!r2) {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucket = process.env.R2_BUCKET_NAME;
    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
      throw new Error("File storage is not configured: set the R2_* variables");
    }
    r2 = {
      bucket,
      client: new S3Client({
        region: "auto",
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId, secretAccessKey },
        // The default adds a checksum to upload URLs, calculated before there is a file.
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
      }),
    };
  }
  return r2;
}

// A URL the browser can upload one file to. R2 refuses a file with another type or size.
export async function createUploadUrl(
  key: string,
  { contentType, size }: StoredFileInfo,
): Promise<string> {
  const { client, bucket } = getR2();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
  });
  return getSignedUrl(client, command, {
    expiresIn: UPLOAD_URL_TTL_SECONDS,
    // `content-type` is only signed when it is listed here.
    signableHeaders: new Set(["host", "content-type", "content-length"]),
  });
}

// Null if there is no such file.
export async function getStoredFileInfo(key: string): Promise<StoredFileInfo | null> {
  const { client, bucket } = getR2();
  try {
    const file = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return { contentType: file.ContentType ?? "", size: file.ContentLength ?? 0 };
  } catch (error) {
    if (error instanceof NotFound) {
      return null;
    }
    throw error;
  }
}

// The file as a stream, so it never has to fit in memory. Null if there is no such file.
export async function getStoredFile(key: string, signal?: AbortSignal): Promise<StoredFile | null> {
  const { client, bucket } = getR2();
  try {
    const file = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }), {
      abortSignal: signal,
    });
    if (!file.Body) {
      return null;
    }
    return {
      body: file.Body.transformToWebStream(),
      contentType: file.ContentType ?? "application/octet-stream",
      size: file.ContentLength ?? 0,
    };
  } catch (error) {
    if (error instanceof NoSuchKey) {
      return null;
    }
    throw error;
  }
}

export async function deleteStoredFile(key: string): Promise<void> {
  const { client, bucket } = getR2();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

// Deletes everything the user ever uploaded, including files that were never saved as an item.
export async function deleteAllUserFiles(userId: string): Promise<void> {
  const { client, bucket } = getR2();
  let continuationToken: string | undefined;
  do {
    // Up to 1,000 files at a time, which is also the most that can be deleted at once.
    const page = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: getUserFilePrefix(userId),
        ContinuationToken: continuationToken,
      }),
    );
    const objects = (page.Contents ?? []).map(({ Key }) => ({ Key }));
    if (objects.length > 0) {
      const result = await client.send(
        new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: objects, Quiet: true } }),
      );
      if (result.Errors?.length) {
        throw new Error(`${result.Errors.length} files could not be deleted`);
      }
    }
    continuationToken = page.NextContinuationToken;
  } while (continuationToken);
}
