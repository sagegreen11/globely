const SIGNED_IN_PATHS = new Set(["/places", "/trips", "/you", "/notes", "/onboarding", "/new-trip"]);

let captured: string | null = null;

function pathFrom(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let path = raw;
  try {
    if (raw.includes("://")) path = new URL(raw).pathname;
  } catch {
    return null;
  }
  const clean = path.split("?")[0].replace(/\/$/, "") || "/";
  return clean;
}

export function isSignedInPath(path: string): boolean {
  return SIGNED_IN_PATHS.has(path) || path.startsWith("/place/") || path.startsWith("/trip/");
}

export function captureLaunchPath(): string | null {
  if (captured) return captured;
  if (typeof window !== "undefined" && window.location?.pathname) {
    captured = pathFrom(window.location.pathname);
  }
  return captured;
}

export function signedInDestination(raw: string | null = captureLaunchPath()): string {
  const path = pathFrom(raw);
  if (path && isSignedInPath(path)) return path;
  return "/(app)";
}

captureLaunchPath();
