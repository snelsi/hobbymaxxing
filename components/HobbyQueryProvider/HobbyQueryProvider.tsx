"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

interface HobbyQueryProviderProps {
  children: ReactNode;
}

export const HobbyQueryProvider = ({ children }: HobbyQueryProviderProps) => {
  const [client] = useState(() => new QueryClient());
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
