const names = {
  en: "English",
  ru: "Русский",
  zh: "简体中文",
  ja: "日本語",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
};

export const selectLanguage = async (page, locale) => {
  await page.locator("header").getByRole("combobox").click();
  await page.getByRole("option", { name: names[locale], exact: true }).click();
};
