import { storyRoute } from "@/components/public/StoryPage";
const route = storyRoute("/scenarios");
export function generateStaticParams() {
  return route.params();
}
export async function generateMetadata(props) {
  return route.metadata(props);
}
export default route.Page;
