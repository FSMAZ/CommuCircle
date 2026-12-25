/**
 * Dashboard tools that aren't open yet. Each one shows a "Coming soon" page
 * instead of the tool. To release a tool in a new version, set it to false.
 * The public website pages stay up and say "Coming soon" on their buttons.
 */
export const COMING_SOON_TABS: Readonly<Record<string, boolean>> = {
  walking: true,
  "need-driver": true,
};

export function isComingSoon(tabId: string): boolean {
  return COMING_SOON_TABS[tabId] === true;
}
