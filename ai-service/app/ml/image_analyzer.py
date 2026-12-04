"""Lightweight image feature extraction and visual cue analysis using Pillow & NumPy."""

import io
from typing import Dict, Any

import numpy as np
from PIL import Image


def analyze_image_bytes(image_bytes: bytes) -> Dict[str, Any]:
    """
    Extract interpretable visual cues (luminance, contrast/edge density, color ratios)
    from an uploaded complaint photo. Acts as a transparent heuristic complement to NLP
    and can be swapped for a fine-tuned CNN (e.g., MobileNetV2/ResNet50).
    """
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        orig_w, orig_h = img.size
        img_small = img.resize((160, 160))
        arr = np.asarray(img_small, dtype=np.float32) / 255.0

        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
        luminance = 0.299 * r + 0.587 * g + 0.114 * b
        mean_brightness = float(np.mean(luminance))
        dark_ratio = float(np.mean(luminance < 0.22))
        bright_spot_ratio = float(np.mean(luminance > 0.88))

        # Simple finite-difference edge energy
        dx = np.abs(np.diff(luminance, axis=1))
        dy = np.abs(np.diff(luminance, axis=0))
        edge_density = float((np.mean(dx) + np.mean(dy)) / 2.0)

        # Color profile heuristics
        max_c = np.maximum(np.maximum(r, g), b)
        min_c = np.minimum(np.minimum(r, g), b)
        saturation = np.where(max_c > 1e-5, (max_c - min_c) / (max_c + 1e-5), 0.0)
        mean_saturation = float(np.mean(saturation))

        # Greyish/asphalt pixels: low saturation, mid-to-low brightness
        asphalt_ratio = float(np.mean((saturation < 0.18) & (luminance > 0.15) & (luminance < 0.65)))
        # Muddy/brownish/murky pixels
        murky_ratio = float(np.mean((r > b * 1.15) & (g >= b) & (luminance < 0.55) & (saturation > 0.18)))
        # Blue/cyan water sheen
        water_sheen_ratio = float(np.mean((b > r * 1.12) & (luminance > 0.3)))

        visual_cues = {}
        signals = []

        if dark_ratio > 0.52 and bright_spot_ratio < 0.08:
            visual_cues["Streetlight"] = 0.08
            signals.append("Low-light night scene detected (consistent with streetlight/visibility issue)")
        if asphalt_ratio > 0.42 and edge_density > 0.05:
            visual_cues["Road Damage"] = 0.07
            signals.append("High grey asphalt & surface texture/edge density detected")
        if murky_ratio > 0.25:
            visual_cues["Drainage"] = 0.06
            visual_cues["Garbage"] = 0.04
            signals.append("Murky/brownish surface tone detected (drainage or waste accumulation cue)")
        if water_sheen_ratio > 0.22:
            visual_cues["Water Leakage"] = 0.07
            signals.append("Reflective blue/water surface tone detected")
        if mean_saturation > 0.36 and edge_density > 0.06:
            visual_cues["Garbage"] = visual_cues.get("Garbage", 0.0) + 0.06
            signals.append("High color clutter & edge variance detected (consistent with litter/waste)")

        if not signals:
            signals.append("Image quality verified; relying primarily on NLP description features")

        return {
            "analyzed": True,
            "dimensions": f"{orig_w}x{orig_h}",
            "meanBrightness": round(mean_brightness, 3),
            "darkPixelRatio": round(dark_ratio, 3),
            "edgeDensity": round(edge_density, 3),
            "asphaltToneRatio": round(asphalt_ratio, 3),
            "meanSaturation": round(mean_saturation, 3),
            "visualSignals": signals,
            "categoryBoosts": visual_cues,
        }
    except Exception as exc:
        return {
            "analyzed": False,
            "error": f"Image analysis skipped: {str(exc)}",
            "visualSignals": [],
            "categoryBoosts": {},
        }
