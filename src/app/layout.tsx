import "./style.css";
export const metadata = {
  title: "Midpoint — Binary Search Lab",
  description: "Practice binary search with a three-turn Socratic tutor.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
