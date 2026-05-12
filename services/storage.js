import { Paths, File } from "expo-file-system";

const historyFile = new File(Paths.document, "scan_history.json");

export async function getHistory() {
  try {
    if (!historyFile.exists) return [];
    const data = await historyFile.text();
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export async function saveToHistory(entry) {
  try {
    const history = await getHistory();
    history.unshift(entry);
    const trimmed = history.slice(0, 50);
    historyFile.write(JSON.stringify(trimmed));
  } catch (error) {
    console.log("Storage Error:", error.message);
  }
}

export async function clearHistory() {
  try {
    historyFile.write(JSON.stringify([]));
  } catch (error) {
    console.log("Clear History Error:", error.message);
  }
}
