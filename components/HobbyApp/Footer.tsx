import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import { BrandIcon } from "./BrandIcon";
import styles from "./styles.module.css";

export const Footer = () => {
  const t = useTranslations("ui");

  return (
    <footer className={`page-wrap ${styles.footer}`}>
      <Link href="/" className={styles.brandSm}>
        <BrandIcon size={22} />
        Hobby Maxxing
      </Link>
      <div className={styles.footerLinks}>
        <Link href="/guides">{t("articlesNav")}</Link>
        <Link href="/faq">{t("faqNav")}</Link>
      </div>
    </footer>
  );
};
