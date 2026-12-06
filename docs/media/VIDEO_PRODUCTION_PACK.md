# FixSure — AI Video Production Pack & Storyboard

> **Capability Transparency:** This workspace includes AI image generation (`image-generator`), which generated the photorealistic hero poster, brand film thumbnail, and character reference sheet. No AI video generation integration (Veo / Runway / Kling / Luma) is installed in this environment, and no paid video APIs were activated without approval. All website video players, responsive sources, WebVTT captions, and Admin Control Center media controls are wired and ready for the `.mp4` / `.webm` deliverables below.

---

## 1. Required Video Files to Supply

Place the rendered files in `frontend/public/media/` (or upload/link them via **Admin Control Center → Website Management → CMS & Homepage Media**):

1. `fixsure-hero-cinematic-desktop.mp4` (16:9, 1080p, 8–12s, H.264, muted loop, target 1–3 MB)
2. `fixsure-hero-cinematic-mobile.mp4` (9:16 or 4:5, 720p, 8–12s, H.264, muted loop, target < 1.5 MB)
3. `fixsure-hero-cinematic.webm` (VP9/AV1 fallback for desktop)
4. `fixsure-hero-poster.webp` (**Generated** in `frontend/public/media/fixsure-hero-poster.webp`)
5. `fixsure-brand-film-60s.mp4` (16:9, 1080p, 60s, H.264 + AAC audio, target 8–15 MB)
6. `fixsure-brand-film-vertical.mp4` (9:16 social cut, 1080x1920, 60s)
7. `fixsure-brand-film-thumbnail.webp` (**Generated** in `frontend/public/media/fixsure-brand-film-thumbnail.webp`)
8. `fixsure-brand-film-en.vtt` (**Created** in `frontend/public/media/fixsure-brand-film-en.vtt`)

---

## 2. Video Asset A — Homepage Hero Video Prompt (8–12s, Seamless Loop)

**Reference Image:** `frontend/public/media/fixsure-hero-poster.webp`  
**Prompt:**
> Photorealistic macro product cinematography on a deep midnight navy (`#080F1C`) studio cyclorama. A sleek graphite smartphone floats predominantly on the right half of the 16:9 frame, leaving clean negative space on the left. Warm metallic gold (`#C59B43`) rim lighting reveals a fine hairline glass crack on the display. Smooth orbital camera motion as the front glass and OLED assembly separate smoothly in a technically plausible exploded view revealing realistic internal components: battery cell, dark logic board, rear camera array, USB-C charging port, and brushed metal chassis. A subtle warm golden light sweep passes across the components as they smoothly reassemble into a pristine restored smartphone whose OLED screen illuminates with a clean deep-navy and gold gradient wallpaper. Seamless loop back to start. No text, no logos, no particles, no sci-fi holograms, 24fps, anamorphic shallow depth of field.

---

## 3. Video Asset B — Brand Commercial: *"LIFE HAPPENS. FIXSURE FIXES."* (60s)

**Character Reference Sheet:** `docs/media/character-reference-sheet.webp`
- **Character A (Customer):** Indian male professional, 28–32, neatly styled black hair, light blue dress shirt.
- **Character B (Colleague):** Indian male professional, 30–35, smart casual navy blazer over white tee.
- **Character C (FixSure Technician):** Indian male electronics specialist, 28–35, deep navy (`#0B1F3A`) polo shirt, official ID badge, organized black repair toolkit.

| Scene | Time | Setting & Action | Dialogue / VO |
|---|---|---|---|
| **1. The Accident** | 00:00–00:06 | Modern Indian corporate office. Customer walks near desk holding graphite smartphone; it slips and lands face-down in slow motion; hairline crack appears. | Customer: *"Oh no! Not today."* |
| **2. Colleague Recommends** | 00:06–00:15 | Colleague notices damaged phone at desk; natural conversation with subtle office ambience. | Customer: *"I don't even have time to visit a repair shop."* Colleague: *"Why don't you try FixSure? They come directly to you."* Customer: *"Really? That sounds convenient."* |
| **3. Online Booking** | 00:15–00:22 | Customer opens laptop; **screen recording / composited capture of the real FixSure website** selecting device, issue, upfront INR price, and slot. | *(Subtle UI clicks + warm acoustic underscore)* |
| **4. FixSure Arrives** | 00:22–00:30 | Sunlit modern Indian apartment doorway. Technician in deep navy FixSure polo & black toolkit greets customer warmly. *(Apply FixSure emblem in post-production.)* | Technician: *"Hello, I'm from FixSure. I'll take care of your phone."* Customer: *"Great, thank you."* |
| **5. Professional Repair** | 00:30–00:43 | Macro shots of technician's hands on an anti-static mat: precision screwdriver, display assembly replacement, multi-point touch & brightness test, clean reassembly. | *(Precision tool sounds + restrained musical build)* |
| **6. Satisfaction** | 00:43–00:52 | Technician hands back restored phone; customer tests smooth OLED screen and smiles naturally. | Customer: *"That was easier than I expected. Thank you, FixSure!"* Technician: *"Happy to help."* |
| **7. Brand Reveal** | 00:52–01:00 | Pristine smartphone against midnight navy (`#080F1C`) studio backdrop with gold rim light. Post-production overlay: FixSure logo, *"YOUR RELIABLE FIX"*, *"Broken device? We've got you covered. Book your repair today."* | VO (Indian English): *"Life happens. FixSure fixes. Professional device care, delivered to your doorstep. FixSure — Your Reliable Fix."* |

---

## 4. Production Notes & Quality Control
- Label the commercial clearly as an **AI-generated illustrative brand film**; never present fictional characters as real testimonials or real employees.
- Do not display `fixsure.in` in Scene 7 overlays until DNS verification is completed; use `https://fixsure-zeta.vercel.app` or update post-verification.
- Keep compressed hero video at `1–3 MB` and full 60s commercial at `8–15 MB`, served from CDN/object storage (not Base64 inside PostgreSQL).
