import "./admin.css";
export const metadata = {
  title: "Menu studio | Al Nahda",
  robots: { index: false, follow: false },
};
export default function Layout({ children }) {
  return <div className="studio">{children}</div>;
}
