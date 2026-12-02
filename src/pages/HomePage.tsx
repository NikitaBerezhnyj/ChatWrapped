import { ArrowUpRight, CircleHelp } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "../components/Button";
import { ErrorMessage } from "../components/ErrorMessage";
import { ExportGuideModal } from "../components/ExportGuideModal";
import { Page } from "../components/Page";
import { PageIntro } from "../components/PageIntro";
import styles from "./HomePage.module.css";

interface HomePageProps {
  isLoading: boolean;
  error: string | null;
  onImport: (file: File) => void;
}

function HomePage({ isLoading, error, onImport }: HomePageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";

    if (file) {
      onImport(file);
    }
  }

  return (
    <>
      <Page>
        <header className={styles.header}>
          <a className={styles.brand} href="./">
            <img
              className={styles.brandSymbol}
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
            />
            <span>Chat Wrapped</span>
          </a>
        </header>

        <section className={styles.hero}>
          <div className={styles.heroContent}>
            <PageIntro
              size="hero"
              title={
                <>
                  Your conversations.
                  <br />
                  <span className={styles.heroTitleAccent}>Your story.</span>
                </>
              }
              description="The little moments, the big numbers, the words you kept repeating. See your conversation from a different perspective."
            />

            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={handleFileChange}
            />

            <div className={styles.actions}>
              <Button disabled={isLoading} onClick={() => inputRef.current?.click()}>
                <span>{isLoading ? "Analyzing…" : "Import Telegram export"}</span>
                {!isLoading && <ArrowUpRight width={19} aria-hidden="true" />}
              </Button>

              <Button variant="outline" onClick={() => setIsGuideOpen(true)}>
                <span>How to export a chat</span>
                <CircleHelp width={19} aria-hidden="true" />
              </Button>
            </div>

            {isLoading && (
              <p className={styles.importStatus} role="status">
                Processing your conversation locally...
              </p>
            )}

            {error && <ErrorMessage message={error} />}

            <div className={styles.privacyNote}>
              <span className={styles.privacyDot} />
              Your data stays in your browser
            </div>
          </div>

          <div className={styles.preview} aria-hidden="true">
            <div className={`${styles.previewCard} ${styles.previewCardBack}`}>
              <span>YOUR WORDS</span>
              <strong>hello!</strong>
              <strong>always</strong>
              <strong>haha</strong>
            </div>

            <div className={`${styles.previewCard} ${styles.previewCardFront}`}>
              <span>YOUR CONVERSATION</span>
              <strong>∞</strong>
              <small>MESSAGES & MEMORIES</small>
            </div>

            <span className={`${styles.previewStar} ${styles.previewStarOne}`}>✳</span>

            <span className={`${styles.previewStar} ${styles.previewStarTwo}`}>✳</span>
          </div>
        </section>

        <footer className={styles.footer}>
          <span>Chat Wrapped</span>
          <span>Made of messages.</span>
        </footer>
      </Page>

      {isGuideOpen && <ExportGuideModal onClose={() => setIsGuideOpen(false)} />}
    </>
  );
}

export default HomePage;
