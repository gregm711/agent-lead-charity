import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/newsreader/latin-400.css";
import "@fontsource/newsreader/latin-500.css";
import "@fontsource/newsreader/latin-400-italic.css";
import "./style.css";
export const metadata = {
  title: "Common Good · Autonomous philanthropy",
  description:
    "Follow an open experiment in grant research. Compare evidence, challenge a decision and explore your own giving priorities.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
