import { APP_NAME } from "../../core/constants/app_constants";

/**
 * Temporary placeholder used while Phase 3 screens are built.
 * Renders the screen title so routing can be verified visually.
 */
export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
      }}
    >
      <h1 style={{ margin: 0, fontWeight: 600 }}>{title}</h1>
      <p style={{ color: "var(--color-muted)", margin: 0 }}>
        {APP_NAME} — Phase 0 shell
      </p>
    </main>
  );
}
