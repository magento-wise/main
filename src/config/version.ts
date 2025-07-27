export const VERSION_CONFIG = {
  title: "DEVELOPER-2708-4",
  currentIssue: "Remove duplicate ImageIcon - Single icon only",
  lastUpdated: new Date().toISOString(),
  version: "1.0.0"
};

export const updateVersion = (newTitle: string, issue: string) => {
  VERSION_CONFIG.title = newTitle;
  VERSION_CONFIG.currentIssue = issue;
  VERSION_CONFIG.lastUpdated = new Date().toISOString();
}; 