import studio from "@/components/games/studio.module.css";

/** Watch With sits on the shared game show studio stage (Nov 2026). */
export default function WatchWithLayout({ children }) {
  return <div className={`${studio.studio} min-h-screen`}>{children}</div>;
}
