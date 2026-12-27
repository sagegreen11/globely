export function readAuthLink(url: string): {
  code: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  tokenHash: string | null;
  type: string | null;
  error: string | null;
} {
  const hashIndex = url.indexOf("#");
  const queryIndex = url.indexOf("?");
  const queryEnd = hashIndex >= 0 ? hashIndex : url.length;
  const query = queryIndex >= 0 ? url.slice(queryIndex + 1, queryEnd) : "";
  const hash = hashIndex >= 0 ? url.slice(hashIndex + 1) : "";
  const params = new URLSearchParams(query);
  const hashParams = new URLSearchParams(hash);
  const read = (key: string) => params.get(key) || hashParams.get(key);

  return {
    code: read("code"),
    accessToken: read("access_token"),
    refreshToken: read("refresh_token"),
    tokenHash: read("token_hash"),
    type: read("type"),
    error: read("error_description") || read("error"),
  };
}
