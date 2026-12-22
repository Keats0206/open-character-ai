// Chat threads are private, per-user pages: keep them out of search results.
export const metadata = {
  robots: { index: false, follow: false },
};

export default function ChatLayout({ children }) {
  return children;
}
