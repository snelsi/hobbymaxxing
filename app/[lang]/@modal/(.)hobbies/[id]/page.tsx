import { Details } from "@/app/hobbies/_components/Details";

export { generateHobbyMetadata as generateMetadata } from "@/app/hobbies/_metadata";

const Page = async ({ params }: PageProps<"/[lang]/hobbies/[id]">) => {
  const { id } = await params;

  return <Details id={id} modal />;
};

export default Page;
