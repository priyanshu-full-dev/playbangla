const TimerOverlay = ({ gameTime = 0, totalTime = 44 }) => {
  const safeTime = Math.round(Number(gameTime));
  if (isNaN(safeTime) || safeTime <= 0) return null;

  const isDanger = safeTime <= 5;

  const radius = 24;
  const circumference = 2 * Math.PI * radius;

  const safeTotal = Number(totalTime) || 44;
  const progress = safeTotal > 0 ? safeTime / safeTotal : 0;
  const offset = circumference * progress;

  return (
    <div
      style={{
        position: "absolute",
        right: "4px",
        width: "52px",
        height: "52px",
        borderRadius: "50%",
        background: "#000",
      }}
    >
      <svg
        width="52"
        height="52"
        style={{
          position: "absolute",
          inset: 0,
        }}
      >
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke="#222"
          strokeWidth="5"
        />

        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke={isDanger ? "#ff0000" : "green"}
          strokeWidth="5"
         strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 26 26)"
          style={{
            transition: "stroke-dashoffset 1s linear",
          }}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          color: isDanger ? "#ff0000" : "#fff",
          fontWeight: "bold",
          fontSize: "18px",
          animation: isDanger ? "pulse 0.5s infinite alternate" : "none",
        }}
      >
        {safeTime}
      </div>

      <style>
        {`
          @keyframes pulse {
            from { transform: scale(1); }
            to { transform: scale(1.25); }
          }
        `}
      </style>
    </div>
  );
};

export default TimerOverlay;