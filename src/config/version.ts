export const VERSION_CONFIG = {
  title: "DEVELOPER-2707-7",
  currentIssue: "Change title color to green",
  lastUpdated: new Date().toISOString(),
  version: "1.0.0"
};

export const updateVersion = (newTitle: string, issue: string) => {
  VERSION_CONFIG.title = newTitle;
  VERSION_CONFIG.currentIssue = issue;
  VERSION_CONFIG.lastUpdated = new Date().toISOString();
}; 