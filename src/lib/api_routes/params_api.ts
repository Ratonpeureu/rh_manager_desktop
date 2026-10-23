import { api, buildUrl, ApiError, getToken } from "@/lib/api"

/** PUT /auth/profile/me — mise à jour du profil entreprise. */
export async function authUpdateProfile(
  payload: Record<string, any>,
): Promise<any> {
  return api("/auth/profile/me", {
    method: "PUT",
    body: payload,
    rawJson: true,
  })
}






/**
 * GET /api/app-mobile/qr-url
 * URL cible du QR code + URL publique de l'image PNG.
 */
export async function paramsApkQrUrl(): Promise<{
  target_url: string;
  qr_url: string;
  label: string;
}> {
  return api("/api/app-mobile/qr-url", { rawJson: true });
}

/**
 * GET /api/app-mobile/versions
 * Liste des APK disponibles + métadonnées de la dernière version.
 */
export async function paramsApkVersions(): Promise<{
  latest: {
    filename: string;
    size_bytes: number;
    size_mb: number;
    modified_at: string;
    sha256: string;
    download_url: string;
  } | null;
  all_versions: Array<{
    filename: string;
    size_bytes: number;
    size_mb: number;
    modified_at: string;
    sha256: string;
    download_url: string;
  }>;
}> {
  return api("/api/app-mobile/versions", { rawJson: true });
}






/**
 * GET /api/app-desktop/versions
 * Liste des installateurs Windows (auth requise).
 */
export async function paramsDesktopVersions(): Promise<{
  latest: {
    filename: string;
    size_bytes: number;
    size_mb: number;
    modified_at: string;
    sha256: string;
  } | null;
  all_versions: Array<{
    filename: string;
    size_bytes: number;
    size_mb: number;
    modified_at: string;
    sha256: string;
  }>;
}> {
  return api("/api/app-desktop/versions", { rawJson: true });
}

/**
 * Télécharge l'installateur Windows.
 * ⚠️ Route protégée par JWT → on ne peut PAS utiliser <a href>.
 * On fetch avec Authorization, on récupère un Blob, on le retourne.
 */
export async function downloadCollaboDesktop(): Promise<{
  blob: Blob;
  filename: string;
}> {
  const t = getToken();
  const headers: Record<string, string> = {};
  if (t) headers["Authorization"] = `Bearer ${t}`;

  const res = await fetch(buildUrl("/api/app-desktop/latest"), {
    method: "GET",
    headers,
    credentials: "include",
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(
      data.detail || data.message || `Erreur ${res.status}`,
      res.status,
      data,
    );
  }

  const cd = res.headers.get("content-disposition") || "";
  const match = cd.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : "Collabo-setup.exe";

  return { blob: await res.blob(), filename };
}





