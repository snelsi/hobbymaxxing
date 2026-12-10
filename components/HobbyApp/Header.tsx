import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import { BrandIcon } from "./BrandIcon";
import { LanguageSelect } from "./LanguageSelect";
import { navigation } from "./navigation";

import styles from "./styles.module.css";

interface HeaderProps {
  pathname: string;
}

export const Header = ({ pathname }: HeaderProps) => {
  const t = useTranslations("ui");

  return (
    <header className="border-b border-line">
      <div className={`page-wrap ${styles.headerInner}`}>
        <Link href="/" className={styles.brand} aria-label="Hobby Maxxing">
          <BrandIcon size={36} />
          Hobby Maxxing
        </Link>
        <nav className={styles.nav}>
          {navigation.map(({ path, key, Icon }) => (
            <Link
              aria-current={pathname === path ? "page" : undefined}
              href={path}
              key={path}
            >
              <Icon />
              {t(key)}
            </Link>
          ))}
        </nav>

        <LanguageSelect />
      </div>
    </header>
  );
};
