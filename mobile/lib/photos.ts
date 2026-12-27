import { isPhotoMime, isPhotoSize, PHOTO_MAX_BYTES } from "@globe/shared";
import * as ImagePicker from "expo-image-picker";
import { dataErrorMessage, STORAGE_SETUP_MESSAGE } from "./errors";
import { newId } from "./ids";
import { supabase } from "./supabase";

export type UploadedPhoto = { id: string; url: string | null };

function mimeFromAsset(asset: ImagePicker.ImagePickerAsset): string {
  const mime = asset.mimeType?.toLowerCase() ?? "";
  if (mime === "image/jpg") return "image/jpeg";
  if (isPhotoMime(mime)) return mime;
  const name = asset.fileName?.toLowerCase() ?? asset.uri.toLowerCase();
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

export async function pickPhoto(fromCamera = false): Promise<ImagePicker.ImagePickerAsset | null> {
  const permission = fromCamera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(fromCamera ? "Camera permission is needed to take a photo." : "Photo library permission is needed to choose a photo.");
  }
  const result = fromCamera
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
  if (result.canceled || !result.assets[0]) return null;
  return result.assets[0];
}

export async function uploadPickedPhoto(
  asset: ImagePicker.ImagePickerAsset,
  ownerId: string,
  groupId?: string | null,
): Promise<UploadedPhoto> {
  if (!supabase) throw new Error("Supabase is not connected.");
  const mime = mimeFromAsset(asset);
  const response = await fetch(asset.uri);
  const bytes = await response.arrayBuffer();
  if (!isPhotoSize(bytes.byteLength)) {
    throw new Error(`Choose a photo under ${Math.round(PHOTO_MAX_BYTES / 100000) / 10} MB.`);
  }
  const id = newId();
  const storagePath = `${ownerId}/${id}`;
  const upload = await supabase.storage.from("trip-photos").upload(storagePath, bytes, {
    contentType: mime,
    upsert: false,
  });
  if (upload.error) throw new Error(dataErrorMessage(upload.error) || STORAGE_SETUP_MESSAGE);
  const inserted = await supabase.from("photos").insert({
    id,
    owner_id: ownerId,
    group_id: groupId ?? null,
    storage_path: storagePath,
    mime,
  });
  if (inserted.error) throw new Error(dataErrorMessage(inserted.error));
  return { id, url: await signedPhotoUrl(id) };
}

export async function signedPhotoUrl(photoId: string | null | undefined): Promise<string | null> {
  if (!photoId || !supabase) return null;
  const row = await supabase.from("photos").select("storage_path").eq("id", photoId).maybeSingle();
  if (row.error || !row.data?.storage_path) return null;
  const signed = await supabase.storage.from("trip-photos").createSignedUrl(row.data.storage_path, 3600);
  return signed.data?.signedUrl ?? null;
}
