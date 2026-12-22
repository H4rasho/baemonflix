export function parseHttpsUrl(value: string): URL | undefined {
  if (!/^https:\/\/[^/]/i.test(value) || /[\s\\<>\p{Cc}]/u.test(value)) return;

  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (url?.protocol === "https:" && !url.username && !url.password && !url.port) {
    return url;
  }
}

export function isHttpsOrigin(value: string): boolean {
  const url = parseHttpsUrl(value);
  return url !== undefined && url.href === `${url.origin}/`;
}
