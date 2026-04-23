import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl as presignUrl } from "@aws-sdk/s3-request-presigner";

let cachedClient: S3Client | null = null;

function getRequiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
}

function getBucketName() {
  return getRequiredEnv("HETZNER_STORAGE_BUCKET");
}

function getClient() {
  if (cachedClient) {
    return cachedClient;
  }

  cachedClient = new S3Client({
    region: process.env.HETZNER_STORAGE_REGION ?? "eu-central",
    endpoint: getRequiredEnv("HETZNER_STORAGE_ENDPOINT"),
    credentials: {
      accessKeyId: getRequiredEnv("HETZNER_STORAGE_ACCESS_KEY"),
      secretAccessKey: getRequiredEnv("HETZNER_STORAGE_SECRET_KEY"),
    },
  });

  return cachedClient;
}

export async function uploadFile(key: string, body: Buffer, contentType: string) {
  await getClient().send(
    new PutObjectCommand({
      Bucket: getBucketName(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );

  return key;
}

export async function downloadFile(key: string) {
  const response = await getClient().send(
    new GetObjectCommand({
      Bucket: getBucketName(),
      Key: key,
    }),
  );

  const bytes = await response.Body?.transformToByteArray();
  if (!bytes) {
    throw new Error(`Storage object ${key} had no body`);
  }

  return Buffer.from(bytes);
}

export function getSignedUrl(key: string, expiresInSeconds: number) {
  return presignUrl(
    getClient(),
    new GetObjectCommand({
      Bucket: getBucketName(),
      Key: key,
    }),
    { expiresIn: expiresInSeconds },
  );
}
