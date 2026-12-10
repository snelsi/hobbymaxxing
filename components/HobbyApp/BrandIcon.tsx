import styles from "./styles.module.css";

export const BrandIcon = ({ size }: { size: number }) => (
  <svg
    aria-hidden="true"
    className={styles.brandIcon}
    width={size}
    height={size}
    viewBox="0 0 64 64"
  >
    <rect width="64" height="64" rx="16" fill="#254b36" />
    <g className={styles.brandFlower} fill="#d2ec9c">
      <ellipse cx="32" cy="21" rx="6" ry="15" />
      <ellipse cx="32" cy="21" rx="6" ry="15" transform="rotate(45 32 32)" />
      <ellipse cx="32" cy="21" rx="6" ry="15" transform="rotate(90 32 32)" />
      <ellipse cx="32" cy="21" rx="6" ry="15" transform="rotate(135 32 32)" />
      <ellipse cx="32" cy="21" rx="6" ry="15" transform="rotate(180 32 32)" />
      <ellipse cx="32" cy="21" rx="6" ry="15" transform="rotate(225 32 32)" />
      <ellipse cx="32" cy="21" rx="6" ry="15" transform="rotate(270 32 32)" />
      <ellipse cx="32" cy="21" rx="6" ry="15" transform="rotate(315 32 32)" />
      <circle cx="32" cy="32" r="5" fill="#254b36" />
    </g>
  </svg>
);
