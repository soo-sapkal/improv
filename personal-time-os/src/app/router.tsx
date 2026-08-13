import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./shell/Layout";
import { PlaceholderScreen } from "../shared/components/PlaceholderScreen";

/**
 * Route tree (spec §48). All routes are defined up-front; the shell is
 * replaced by the bottom-nav scaffold in Phase 3.
 */
const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <PlaceholderScreen title="Home" /> },
      { path: "home", element: <PlaceholderScreen title="Home" /> },
      { path: "tasks", element: <PlaceholderScreen title="Tasks" /> },
      { path: "history", element: <PlaceholderScreen title="History" /> },
      { path: "analytics", element: <PlaceholderScreen title="Analytics" /> },
      {
        path: "commitments",
        element: <PlaceholderScreen title="Commitments" />,
      },
      { path: "settings", element: <PlaceholderScreen title="Settings" /> },
      { path: "login", element: <PlaceholderScreen title="Login" /> },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
