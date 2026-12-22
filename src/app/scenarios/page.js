import PublicHeader from "@/components/public/PublicHeader";
import { library } from "@/lib/library";
import Search from "@/components/public/Search";
import characters from "@/content/cast";
export const metadata = {
  title: "Interactive AI roleplay scenarios and prompts | MuseGen",
  alternates: { canonical: "/scenarios" },
};
export default function Stories() {
  return (
    <>
      <PublicHeader />
      <div className="max-w-6xl mx-auto p-6">
        <h1 className="text-4xl font-bold my-6">
          Where does your story begin?
        </h1>
        <Search
          rows={[
            ...library.map(({ path, title, description }) => ({
              path,
              title,
              description,
              tag: path.split("/")[1],
            })),
            ...characters.map((c) => ({
              path: "/characters/" + c.slug,
              title: c.name,
              description: c.tagline,
              tag: c.tags.join(" "),
            })),
          ]}
        />
      </div>
    </>
  );
}
