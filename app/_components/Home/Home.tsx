import { Featured } from "./Featured";
import { Guides } from "./Guides";
import { Hero } from "./Hero";
import { Interests } from "./Interests";

export const Home = () => {
  return (
    <main className="page-wrap pt-6 max-md:pt-3">
      <Hero />
      <Interests />
      <Featured />
      <Guides />
    </main>
  );
};
