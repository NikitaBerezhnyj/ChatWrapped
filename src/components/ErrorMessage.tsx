import { CircleAlert } from "lucide-react";
import styles from "./ErrorMessage.module.css";

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div className={styles.error} role="alert">
      <CircleAlert className={styles.icon} width={18} height={18} aria-hidden="true" />
      <div>
        <strong className={styles.title}>Something went wrong</strong>
        <p className={styles.message}>{message}</p>
      </div>
    </div>
  );
}
