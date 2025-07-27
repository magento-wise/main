export const VERSION_CONFIG = {
  title: "DEVELOPER-2708-1",
  currentIssue: "Fix YouTube API key detection - Remove expensive validation calls",
  lastUpdated: new Date().toISOString(),
  version: "1.0.0"
};

export const updateVersion = (newTitle: string, issue: string) => {
  VERSION_CONFIG.title = newTitle;
  VERSION_CONFIG.currentIssue = issue;
  VERSION_CONFIG.lastUpdated = new Date().toISOString();
}; 