export default function AdminLoading() {
  return (
    <div
      style={{
        padding: "2rem",
        display: "grid",
        gap: "1.5rem",
        minHeight: "60vh",
      }}
      aria-busy="true"
      aria-label="Loading admin panel"
    >
      <div className="nav-progress-bar" />
      <div className="skeleton-pulse" style={{ height: 36, width: 260, borderRadius: 10 }} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton-pulse" style={{ height: 110, borderRadius: 14 }} />
        ))}
      </div>
      <div className="skeleton-pulse" style={{ height: 320, borderRadius: 16 }} />
    </div>
  );
}
