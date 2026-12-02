import { useState } from "react";
import { StoryErrorBoundary } from "./components/StoryErrorBoundary";
import { applyNames, hideMessageTextSlides, type PreparedPresentation } from "./core/presentation";
import { useTheme } from "./hooks/useTheme";
import { buildPresentation, discardChat, importChat, type ImportedChat } from "./lib/chat-worker";
import CustomizePage, { type StorySettings } from "./pages/CustomizePage";
import HomePage from "./pages/HomePage";
import StoryPage from "./pages/StoryPage";

function App() {
  const [imported, setImported] = useState<ImportedChat | null>(null);
  const [presentation, setPresentation] = useState<PreparedPresentation | null>(null);
  const [settings, setSettings] = useState<StorySettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [theme, setTheme] = useTheme();

  async function runTask(task: () => Promise<void>) {
    setIsLoading(true);
    setError(null);

    try {
      await task();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Couldn't process this chat. Try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleImport(file: File) {
    runTask(async () => setImported(await importChat(file)));
  }

  function handleStartStory(storySettings: StorySettings) {
    if (!imported) {
      return;
    }

    const { names, hideTextSlides, period } = storySettings;
    setSettings(storySettings);

    runTask(async () => {
      const prepared = await buildPresentation(period);
      const namedData = applyNames(prepared.data, names);

      setPresentation({
        ...prepared,
        data: hideTextSlides ? hideMessageTextSlides(namedData) : namedData
      });
    });
  }

  function handleBack() {
    discardChat();
    setImported(null);
    setSettings(null);
    setError(null);
  }

  function handleCloseStory() {
    setPresentation(null);
  }

  function handleStoryError() {
    setPresentation(null);
    handleBack();
  }

  if (presentation) {
    return (
      <StoryErrorBoundary onBack={handleStoryError}>
        <StoryPage presentation={presentation} theme={theme} onClose={handleCloseStory} />
      </StoryErrorBoundary>
    );
  }

  if (imported) {
    return (
      <CustomizePage
        chat={imported}
        periods={imported.periods}
        initialSettings={settings}
        isLoading={isLoading}
        error={error}
        theme={theme}
        onThemeChange={setTheme}
        onStart={handleStartStory}
        onBack={handleBack}
      />
    );
  }

  return <HomePage isLoading={isLoading} error={error} onImport={handleImport} />;
}

export default App;
