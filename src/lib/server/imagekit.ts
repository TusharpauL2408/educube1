import ImageKit from "imagekit";
import { env, ensureImageKitConfigured } from "./env";

declare global {
  // eslint-disable-next-line no-var
  var _imagekit: ImageKit | undefined;
}

export function getImageKit() {
  ensureImageKitConfigured();
  if (!global._imagekit) {
    global._imagekit = new ImageKit({
      publicKey: env.IMAGEKIT_PUBLIC_KEY,
      privateKey: env.IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: env.IMAGEKIT_URL_ENDPOINT,
    });
  }
  return global._imagekit;
}
