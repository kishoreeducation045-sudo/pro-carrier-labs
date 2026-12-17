export default function Loading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-page)",
        color: "var(--text-primary)",
        padding: "7.5rem 1.5rem 4rem",
      }}
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="nav-progress-bar" />
      <div className="section-container" style={{ display: "grid", gap: "2rem" }}>
        <div
          className="skeleton-pulse"
          style={{ height: 42, width: "60%", maxWidth: 520, borderRadius: 12 }}
        />
        <div
          className="skeleton-pulse"
          style={{ height: 22, width: "45%", maxWidth: 380, borderRadius: 8 }}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "1.25rem",
            marginTop: "1rem",
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="skeleton-pulse"
              style={{ height: 140, borderRadius: 16 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
