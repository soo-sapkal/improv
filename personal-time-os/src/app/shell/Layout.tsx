import { Outlet } from "react-router-dom";

/**
 * Shell layout — hosts the bottom navigation (Home / Tasks / History /
 * Analytics). Real navigation UI lands in Phase 3; this stub proves the
 * routing tree compiles and renders.
 */
export default function Layout() {
  return (
    <div style={{ minHeight: "100vh" }}>
      <Outlet />
    </div>
  );
}
