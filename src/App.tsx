import { useState } from "react";
import { StoryErrorBoundary } from "./components/StoryErrorBoundary";
import type { Period } from "./core/period";
import {
  applyNames,
  hideMessageTextSlides,
  type PreparedPresentation,
  type PresentationNames
} from "./core/presentation";
import { useTheme } from "./hooks/useTheme";
import { buildPresentation, discardChat, importChat, type ImportedChat } from "./lib/chat-worker";
import CustomizePage from "./pages/CustomizePage";
import HomePage from "./pages/HomePage";
import StoryPage from "./pages/StoryPage";

function App() {
  const [imported, setImported] = useState<ImportedChat | null>(null);
  const [presentation, setPresentation] = useState<PreparedPresentation | null>(null);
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

  function handleStartStory(names: PresentationNames, hideTextSlides: boolean, period: Period) {
    if (!imported) {
      return;
    }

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
    setError(null);
  }

  function handleCloseStory() {
    discardChat();
    setPresentation(null);
    setImported(null);
  }

  if (presentation) {
    return (
      <StoryErrorBoundary onBack={handleCloseStory}>
        <StoryPage presentation={presentation} theme={theme} onClose={handleCloseStory} />
      </StoryErrorBoundary>
    );
  }

  if (imported) {
    return (
      <CustomizePage
        chat={imported}
        periods={imported.periods}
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
