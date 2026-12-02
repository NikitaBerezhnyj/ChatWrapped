import styles from "./Title.module.css";

interface Props {
  lines: string[];
  display?: boolean;
  outlineLine?: number;
  clamped?: boolean;
  as?: "h2" | "p";
}

export function Title({ lines, display, outlineLine, clamped, as: Tag = "h2" }: Props) {
  return (
    <Tag
      className={styles.title}
      data-display={display || undefined}
      data-clamped={clamped || undefined}
    >
      {lines.map((line, index) => (
        <span key={line} data-outline={index === outlineLine || undefined}>
          {line}
        </span>
      ))}
    </Tag>
  );
}
