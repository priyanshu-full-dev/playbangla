import { generatePresignedUrlFromS3Url } from "../../socketClient";

export function formatS3PathStyle(url) {
  if (typeof url !== "string" || !url.trim()) return url;
  if (/^https?:\/\/s3[.-]/i.test(url)) return url;

  let formatted = url.replace(
    /^https?:\/\/([^/]+)\.s3\.([^/]+)\.amazonaws\.com\/(.*)$/i,
    "https://s3.$2.amazonaws.com/$1/$3"
  );
  if (formatted === url) {
    formatted = url.replace(
      /^https?:\/\/([^/]+)\.s3\.amazonaws\.com\/(.*)$/i,
      "https://s3.amazonaws.com/$1/$2"
    );
  }
  return formatted;
}

const PRESIGNED_CACHE_TTL_MS = 60 * 60 * 1000;
const presignedUrlCache = new Map();
const inflightPresigned = new Map();

export async function generatePresignedUrl(s3Url) {
  const targetUrl =
    typeof s3Url === "object" && s3Url !== null ? s3Url?.url : s3Url;

  if (typeof targetUrl !== "string" || !targetUrl.trim()) {
    return null;
  }

  const formattedUrl = formatS3PathStyle(targetUrl);

  if (
    formattedUrl.includes("X-Amz-Signature") ||
    formattedUrl.includes("Signature=")
  ) {
    return formattedUrl;
  }

  if (
    (formattedUrl.startsWith("http://") || formattedUrl.startsWith("https://")) &&
    !formattedUrl.includes("amazonaws.com") &&
    !formattedUrl.includes("storag-igambli")
  ) {
    return formattedUrl;
  }

  const cached = presignedUrlCache.get(formattedUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  if (inflightPresigned.has(formattedUrl)) {
    return inflightPresigned.get(formattedUrl);
  }

  const promise = (async () => {
    try {
      const res = await generatePresignedUrlFromS3Url(targetUrl);
      if (res?.url) {
        const signed = formatS3PathStyle(res.url);
        if (presignedUrlCache.size > 300) presignedUrlCache.clear();
        presignedUrlCache.set(formattedUrl, {
          url: signed,
          expiresAt: Date.now() + PRESIGNED_CACHE_TTL_MS,
        });
        return signed;
      }
      return formattedUrl;
    } catch {
      return formattedUrl;
    } finally {
      inflightPresigned.delete(formattedUrl);
    }
  })();

  inflightPresigned.set(formattedUrl, promise);
  return promise;
}
