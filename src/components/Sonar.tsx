export default function Sonar({ tone = "info" }: { tone?: "info" | "success" | "warning" | "danger" }) {
  const color = {
    info: "#7fa8c9",
    success: "#6fcf97",
    warning: "#e8b34d",
    danger: "#e07a6b",
  }[tone];

  return (
    <span className="relative inline-flex h-2.5 w-2.5">
      <span
        className="animate-sonar absolute inline-flex h-full w-full rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}
