import { useMemo, useSyncExternalStore } from "react";

import { isDemo } from "@/data/idb";

// Who is using the app. Kept on the device for now; it becomes the account's profile later.
export type Profile = { name: string; photo: string };

const key = () => "flowance_profile" + (isDemo() ? "_demo" : "");
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("flowance:data", listener); // the sample brings its own name
  return () => {
    listeners.delete(listener);
    window.removeEventListener("flowance:data", listener);
  };
};

export function useProfile(): Profile {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key()) ?? "",
    () => "",
  );
  return useMemo(
    () => ({ name: "", photo: "", ...(raw ? (JSON.parse(raw) as Partial<Profile>) : {}) }),
    [raw],
  );
}

export function saveProfile(profile: Profile) {
  localStorage.setItem(key(), JSON.stringify(profile));
  listeners.forEach((listener) => listener());
}

export const forgetProfile = () => localStorage.removeItem(key());

/** A square, small copy of the chosen picture, so it fits in the device's storage. */
export async function squarePhoto(file: File, size = 192) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas
    .getContext("2d")!
    .drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
  return canvas.toDataURL("image/jpeg", 0.85);
}
