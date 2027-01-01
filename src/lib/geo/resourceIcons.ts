import type maplibregl from "maplibre-gl";
import { SST_CATEGORIES } from "@/lib/scrapers/sstCategories";
import type { SstCategoryId } from "@/types/resources";

function drawCategoryGlyph(
  ctx: CanvasRenderingContext2D,
  category: SstCategoryId,
  color: string
) {
  const cx = 36;
  const cy = 36;
  const r = 24;

  // Outer drop shadow
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.38)";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;

  // Distinct shield / badge silhouette per category family
  ctx.beginPath();
  if (category === "diamond_gems" || category === "coal") {
    // Faceted diamond shape for Coal & Diamond
    ctx.moveTo(cx, cy - r - 2);
    ctx.lineTo(cx + r + 2, cy);
    ctx.lineTo(cx, cy + r + 2);
    ctx.lineTo(cx - r - 2, cy);
    ctx.closePath();
  } else if (category === "gold" || category === "silver_zinc" || category === "iron_ore") {
    // Hexagonal mineral ingot badge
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else if (category === "copper_bauxite") {
    // Rounded triangle ore badge
    ctx.moveTo(cx, cy - r - 2);
    ctx.lineTo(cx + r + 1, cy + r - 4);
    ctx.lineTo(cx - r - 1, cy + r - 4);
    ctx.closePath();
  } else {
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();

  // Crisp white border
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = "#FFFFFF";
  ctx.stroke();

  // Inner symbol artwork
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (category) {
    case "coal": {
      // Crossed pickaxe lines + mineral chunk
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 8);
      ctx.lineTo(cx + 8, cy - 8);
      ctx.moveTo(cx - 7, cy - 6);
      ctx.quadraticCurveTo(cx + 2, cy - 11, cx + 9, cy - 3);
      ctx.stroke();
      break;
    }
    case "gold": {
      // Chemical symbol Au inside gold hexagon
      ctx.font = "bold 20px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Au", cx, cy + 1);
      break;
    }
    case "silver_zinc": {
      ctx.font = "bold 20px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Ag", cx, cy + 1);
      break;
    }
    case "iron_ore": {
      ctx.font = "bold 20px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Fe", cx, cy + 1);
      break;
    }
    case "copper_bauxite": {
      ctx.font = "bold 16px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Cu", cx, cy + 5);
      break;
    }
    case "diamond_gems": {
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 2);
      ctx.lineTo(cx - 5, cy - 9);
      ctx.lineTo(cx + 5, cy - 9);
      ctx.lineTo(cx + 10, cy - 2);
      ctx.lineTo(cx, cy + 11);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "uranium_atomic": {
      // Atom orbits + core dot
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      for (const angle of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "oil_gas": {
      // Flame / oil droplet
      ctx.beginPath();
      ctx.moveTo(cx, cy - 13);
      ctx.bezierCurveTo(cx + 11, cy + 1, cx + 10, cy + 13, cx, cy + 13);
      ctx.bezierCurveTo(cx - 10, cy + 13, cx - 11, cy + 1, cx, cy - 13);
      ctx.fillStyle = "#F59E0B";
      ctx.fill();
      break;
    }
    case "hydro_dam": {
      // Double water wave bars
      ctx.lineWidth = 2.8;
      for (const yOff of [-4, 4]) {
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy + yOff);
        ctx.quadraticCurveTo(cx - 5, cy + yOff - 5, cx, cy + yOff);
        ctx.quadraticCurveTo(cx + 5, cy + yOff + 5, cx + 11, cy + yOff);
        ctx.stroke();
      }
      break;
    }
    case "solar_renewable": {
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 9.5, cy + Math.sin(a) * 9.5);
        ctx.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
        ctx.stroke();
      }
      break;
    }
    case "steel_industry": {
      // Factory / gear silhouette
      ctx.fillRect(cx - 10, cy - 1, 20, 11);
      ctx.fillRect(cx - 9, cy - 11, 5, 10);
      ctx.fillRect(cx - 1, cy - 7, 5, 6);
      break;
    }
    case "ports_transport": {
      // Anchor
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 3.2, 0, Math.PI * 2);
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 11);
      ctx.moveTo(cx - 7, cy - 1);
      ctx.lineTo(cx + 7, cy - 1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 9.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }
    case "heritage_sites": {
      // Classical pediment + 3 pillars
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 4);
      ctx.lineTo(cx, cy - 12);
      ctx.lineTo(cx + 12, cy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cx - 9, cy - 2, 3.5, 11);
      ctx.fillRect(cx - 1.75, cy - 2, 3.5, 11);
      ctx.fillRect(cx + 5.5, cy - 2, 3.5, 11);
      ctx.fillRect(cx - 12, cy + 10, 24, 2.5);
      break;
    }
  }
}

export function registerResourceIcons(map: maplibregl.Map): void {
  if (typeof document === "undefined") return;

  for (const cat of SST_CATEGORIES) {
    const iconName = `sst-${cat.id}`;
    if (map.hasImage(iconName)) continue;

    const canvas = document.createElement("canvas");
    canvas.width = 72;
    canvas.height = 72;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    drawCategoryGlyph(ctx, cat.id, cat.color);
    const imgData = ctx.getImageData(0, 0, 72, 72);
    map.addImage(iconName, imgData, { pixelRatio: 2.2 });
  }
}
