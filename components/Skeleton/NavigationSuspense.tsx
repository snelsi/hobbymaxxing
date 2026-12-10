import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";

interface NavigationSuspenseProps {
  children: ReactNode;
  fallback: ReactNode;
}

/** A full document must be readable before hydration. React can reveal streamed content during router fetches. */
export const NavigationSuspense = async ({
  children,
  fallback,
}: NavigationSuspenseProps) => {
  const request = await headers();
  if (request.get("sec-fetch-dest") !== "empty") return children;

  return <Suspense fallback={fallback}>{children}</Suspense>;
};
