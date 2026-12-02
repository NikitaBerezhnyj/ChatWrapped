import styles from "./Title.module.css";

interface Props {
  lines: string[];
  display?: boolean;
  outlineLine?: number;
  clamped?: boolean;
}

export function Title({ lines, display, outlineLine, clamped }: Props) {
  return (
    <h2
      className={styles.title}
      data-display={display || undefined}
      data-clamped={clamped || undefined}
    >
      {lines.map((line, index) => (
        <span key={line} data-outline={index === outlineLine || undefined}>
          {line}
        </span>
      ))}
    </h2>
  );
}
