const SECRET_KEY =
  import.meta.env.VITE_CRYPTO_SECRET ||
  "f3a9b2c8e4d1a7f9b8c6e3d2a1f4c7b9d8e6f5a3b1c2d4e6f8a9b0c1d2e3f4";

let cachedKeyPromise = null;

function getKey() {
  if (!cachedKeyPromise) {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(SECRET_KEY);
    cachedKeyPromise = crypto.subtle
      .digest("SHA-256", keyData)
      .then((hash) =>
        crypto.subtle.importKey(
          "raw",
          hash,
          { name: "AES-GCM" },
          false,
          ["encrypt", "decrypt"]
        )
      )
      .catch((err) => {
        cachedKeyPromise = null;
        throw err;
      });
  }
  return cachedKeyPromise;
}

function uint8ToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(
      null,
      bytes.subarray(i, i + chunkSize)
    );
  }
  return btoa(binary);
}

export async function encryptPayload(text) {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(text);

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );

  const encryptedArray = new Uint8Array(encryptedBuffer);
  const tag = encryptedArray.slice(encryptedArray.length - 16);
  const encrypted = encryptedArray.slice(0, encryptedArray.length - 16);

  const combined = new Uint8Array(iv.length + tag.length + encrypted.length);
  combined.set(iv, 0);
  combined.set(tag, iv.length);
  combined.set(encrypted, iv.length + tag.length);

  return uint8ToBase64(combined);
}

export async function decryptPayload(base64Data) {
  if (!base64Data || typeof base64Data !== "string") return null;

  const key = await getKey();
  const buffer = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));

  const iv = buffer.slice(0, 12);
  const tag = buffer.slice(12, 28);
  const encrypted = buffer.slice(28);

  const encryptedWithTag = new Uint8Array(encrypted.length + tag.length);
  encryptedWithTag.set(encrypted, 0);
  encryptedWithTag.set(tag, encrypted.length);

  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    encryptedWithTag
  );

  return new TextDecoder().decode(decryptedBuffer);
}
