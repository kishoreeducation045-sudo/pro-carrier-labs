export default function WorkshopDetailLoading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-page)",
        color: "var(--text-primary)",
        padding: "8.5rem 1.5rem 5rem",
        maxWidth: 1200,
        margin: "0 auto",
      }}
      aria-busy="true"
      aria-label="Loading workshop details"
    >
      <div className="nav-progress-bar" />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "2.5rem",
          alignItems: "start",
        }}
      >
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div className="skeleton-pulse" style={{ height: 28, width: 150, borderRadius: 999 }} />
          <div className="skeleton-pulse" style={{ height: 48, width: "90%", borderRadius: 12 }} />
          <div className="skeleton-pulse" style={{ height: 84, width: "100%", borderRadius: 12 }} />
          <div className="skeleton-pulse" style={{ height: 220, width: "100%", borderRadius: 16 }} />
        </div>
        <div className="skeleton-pulse" style={{ height: 360, width: "100%", borderRadius: 20 }} />
      </div>
    </div>
  );
}
