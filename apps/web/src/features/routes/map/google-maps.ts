/** Access the Maps JS namespace without fighting Google Identity typings. */
export function getMaps(): typeof google.maps | undefined {
  const g = (window as unknown as { google?: { maps?: typeof google.maps } })
    .google;
  return g?.maps;
}
