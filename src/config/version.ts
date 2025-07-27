export const VERSION_CONFIG = {
  title: "DEVELOPER-2708-3",
  currentIssue: "Refactor Banner Card UI - Single purple Generate Banner button",
  lastUpdated: new Date().toISOString(),
  version: "1.0.0"
};

export const updateVersion = (newTitle: string, issue: string) => {
  VERSION_CONFIG.title = newTitle;
  VERSION_CONFIG.currentIssue = issue;
  VERSION_CONFIG.lastUpdated = new Date().toISOString();
}; 