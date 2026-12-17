export default function WorkshopsLoading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-page)",
        color: "var(--text-primary)",
        padding: "8.5rem 1.5rem 6rem",
        maxWidth: 1280,
        margin: "0 auto",
      }}
      aria-busy="true"
      aria-label="Loading workshops"
    >
      <div className="nav-progress-bar" />
      <div style={{ textAlign: "center", maxWidth: 680, margin: "0 auto 4rem" }}>
        <div
          className="skeleton-pulse"
          style={{ height: 28, width: 160, margin: "0 auto 1.25rem", borderRadius: 999 }}
        />
        <div
          className="skeleton-pulse"
          style={{ height: 44, width: "80%", margin: "0 auto 1rem", borderRadius: 12 }}
        />
        <div
          className="skeleton-pulse"
          style={{ height: 20, width: "60%", margin: "0 auto", borderRadius: 8 }}
        />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: "1.5rem",
        }}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="skeleton-pulse"
            style={{ height: 340, borderRadius: 18 }}
          />
        ))}
      </div>
    </div>
  );
}
