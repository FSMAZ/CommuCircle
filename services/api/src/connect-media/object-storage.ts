import { createHash, randomUUID } from "crypto";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { join } from "path";

export type StoredObject = {
  storage: "local" | "s3";
  objectKey: string;
  byteSize: number;
  contentSha256: string;
};

const LOCAL_ROOT = join(process.cwd(), "uploads", "connect-media");

/**
 * S3-compatible when AWS_S3_BUCKET + credentials exist; otherwise local disk.
 * Never stores encryption private keys.
 */
export async function storeConnectMediaBlob(
  buf: Buffer,
  opts: { mimeType: string; extHint?: string },
): Promise<StoredObject> {
  const contentSha256 = createHash("sha256").update(buf).digest("hex");
  const bucket = process.env.AWS_S3_BUCKET?.trim() || process.env.S3_BUCKET?.trim();
  const endpoint = process.env.S3_ENDPOINT?.trim();

  if (bucket) {
    // Lazy require so local installs without AWS SDK still run.
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3") as {
        S3Client: new (c: object) => { send: (c: unknown) => Promise<unknown> };
        PutObjectCommand: new (i: object) => unknown;
      };
      const key = `connect/${new Date().toISOString().slice(0, 10)}/${randomUUID()}${opts.extHint ?? ""}`;
      const client = new S3Client({
        region: process.env.AWS_REGION || process.env.S3_REGION || "auto",
        ...(endpoint
          ? { endpoint, forcePathStyle: true }
          : {}),
      });
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buf,
          ContentType: opts.mimeType,
          Metadata: { sha256: contentSha256 },
        }),
      );
      return {
        storage: "s3",
        objectKey: key,
        byteSize: buf.length,
        contentSha256,
      };
    } catch (err) {
      throw new Error(
        `S3 upload failed (install @aws-sdk/client-s3 and configure credentials): ${String(err)}`,
      );
    }
  }

  if (!existsSync(LOCAL_ROOT)) mkdirSync(LOCAL_ROOT, { recursive: true });
  const filename = `${randomUUID()}${opts.extHint ?? ".bin"}`;
  const full = join(LOCAL_ROOT, filename);
  writeFileSync(full, buf);
  return {
    storage: "local",
    objectKey: `connect-media/${filename}`,
    byteSize: buf.length,
    contentSha256,
  };
}
