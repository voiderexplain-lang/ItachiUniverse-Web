import React, { useState } from "react";
import { thumbUrl } from "../api.js";

export default function ThumbBadge({ kind, item, label, size = "md", icon = null }) {
  const [broken, setBroken] = useState(false);
  const src = thumbUrl(kind, item);
  const letter = (label || "I").trim().charAt(0).toUpperCase() || "I";

  return (
    <div className={`thumb-box thumb-${size}`}>
      {src && !broken ? (
        <img
          src={src}
          alt={label || ""}
          loading="lazy"
          onError={() => setBroken(true)}
          className="thumb-img"
        />
      ) : (
        <span className="thumb-fallback">{icon || letter}</span>
      )}
    </div>
  );
}
