import { DetailsModalContent } from "@/app/hobbies/_components/Details/DetailsModal";
import { DetailsSkeleton } from "@/app/hobbies/_components/Details/DetailsSkeleton";

const Loading = () => (
  <DetailsModalContent>
    <DetailsSkeleton />
  </DetailsModalContent>
);

export default Loading;
