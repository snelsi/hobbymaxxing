"use client";

import { useLocale } from "next-intl";

import { PageFailure } from "@/app/_components/PageFailure/PageFailure";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return <PageFailure locale={useLocale()} retry={retry} />;
}
