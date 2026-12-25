// Desktop "a newer version is out" check against the latest GitHub release.
// Android is left to Google Play (see UpdatePlugin.kt).

const LATEST = "https://api.github.com/repos/zidniryi/unbagrnd/releases/latest";

/** True when `latest` is a higher x.y.z version than `current`. */
export function isNewer(latest, current) {
  const parse = (v) => String(v).replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const a = parse(latest);
  const b = parse(current);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}

/** The newer release as `{ version, url }`, or null. Silent when offline. */
export async function findUpdate(current, fetchImpl = fetch) {
  try {
    const response = await fetchImpl(LATEST, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) return null;
    const release = await response.json();
    if (!isNewer(release.tag_name, current)) return null;
    return { version: release.tag_name.replace(/^v/, ""), url: release.html_url };
  } catch {
    return null;
  }
}
