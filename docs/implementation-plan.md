# Portfolio implementation plan

## Phase 1 — Foundation and preservation

Keep Hugo and Netlify. Build locally to a temporary output directory. Preserve the six existing articles and their exact /posts/ URLs, repository links, and original media. Review files unique to the tracked public directory and ignored local storage before changing how build output is tracked.

Keep listing metadata in data/projects.yaml and long-form articles in content/. Use stable project keys, placement and order, verification status, technologies, and optional links and media. The archive and future project index can filter the same records. Keep the companion computer marked as emerging until its relationship to the quadcopter is approved. Keep PCB and power supply material within related projects until there is evidence for a standalone entry.

Use the roadmap's initial order. FPGA acquisition has hardware verification, the custom quadcopter has flight testing, the arm is a functional physical prototype, and fixed-wing design and prototyping are in progress. Check those claims against source material before release. The companion software has demonstrated SITL integration. Its status is separate from the aircraft's flight tests. Keep internal milestones in the roadmap.

## Phase 2 — Shared visual system

Build a shared shell and design tokens for typography, color, spacing, gradients, and motion. Start with the references' dark surfaces, angular display type, brass accent, and flat typography-led layouts. Include a keyboard-friendly mobile menu, visible focus, and reduced-motion support from the outset.

## Phase 3 — Homepage

Open on the robotic arm with a responsive poster and authentic footage. Keep identity and calls to action fixed as the montage changes. Configure the montage separately from project placement. Temporary sequences identify their sources. Load the active video only and provide pause, previous, next, and direct selection. Keep the site usable with a poster when playback is unavailable.

Generate Selected Work from the four featured records. Use brief summaries where articles are pending. Start with the local arm, sensor-network, and simulation assets. The media priorities for later updates are actual quadcopter flight and bench footage, FPGA acquisition and frame output, fixed-wing design or fabrication, companion bench/SITL footage, and About photography.

## Later phases

Build the interactive index and archive, then restructure case studies and finish About and Notebook. Check verification labels and validate claims and metrics before release. Confirm the featured order, companion placement, production domain and branch, and current résumé. Review the complete redesign before deployment.

## Run the local preview

Use Hugo 0.150.0, the same version pinned in the Netlify config.

```sh
hugo server --bind 127.0.0.1 --port 1313 --destination /tmp/jase-portfolio-preview --noBuildLock
```

Open http://127.0.0.1:1313/. The temporary destination keeps the preview separate from the tracked public tree.

Edit data/projects.yaml to change project metadata and data/montage.yaml to change the homepage clips. The original sources for the current montage are under static/thumbs. The arm uses robot.mp4 and robot2.jpeg. The other sequences use embed3.mp4 and embed2.png, drone_short.mp4 and drone_sim.png, and rend_short.mp4 and renderer.png. The corresponding derivatives in static/media/hero are muted H.264 MP4s and WebP posters. Only the arm currently has dedicated mobile files.

## Content workflow

- Featured and archive rows use the same records in data/projects.yaml. Change a project's placement without moving its article. Keep its existing URL in the article field. Add a cover, accessible description, and optional silent preview clip to the project record.
- Project articles live under content/projects or at their existing content/posts paths. Set the project front-matter key to the record's stable identifier. Use the figure and demo shortcodes for captioned images, diagrams, and controlled video playback. Supply a VTT captions file for demos with meaningful audio.
- Create a notebook draft with `hugo new content notebook/my-note/index.md`. Notebook entries support Markdown, fenced code with a language identifier, images, and the figure/demo shortcodes. Use `hugo server --buildDrafts` to review drafts locally.
- In data/montage.yaml, set position and mobilePosition to choose how the desktop and mobile crops align. Set focalPoint and mobileFocalPoint to anchor optional zoom. Use zoom and mobileZoom with values at or above 1. The value 1 keeps the original scale. A mobileVideo and mobilePoster can override the desktop assets when a separate crop works better. Confirm that the subject stays visible throughout the clip.

## Refinement backlog

- Review typography, neutral and accent colors, animation timing, and responsive details together after reviewing the main pages.
- Review each montage clip at narrow phone, typical phone, tablet, and laptop sizes. Tune desktop and mobile position, focal point, and zoom against the full clip. Export dedicated mobile footage where the subject moves outside a static crop.
- Add genuine quadcopter, FPGA, and fixed-wing media and full case studies as source material becomes available. Confirm whether to give companion software a standalone page or keep it within the quadcopter case study.
- Confirm personal details and résumé, evidence for public project claims, production domain and branch. Review unique files under public and garbo before any cleanup.

## Visual refinement

- Change `--accent` in `assets/css/portfolio.css` to update links, active rows, focus, buttons, and montage progress. Hover, wash, and track colors are derived from it. Check `--on-accent` against the new accent for readable button text.
- For visual testing, the three featured projects without media can use a `developmentPlaceholder.sourceProject` from `data/projects.yaml`. The index labels the source and renders these placeholders only under Hugo's development server. Production builds and project detail pages use the project's own media when available.
- Revisit the About composition separately. This pass applies the shared visual tokens to it.

## Media annotations

Montage entries accept an optional `annotation` in `data/montage.yaml`. Use `previewAnnotation` on project records in `data/projects.yaml` for index and archive previews. Omit either field for unannotated media. For a case-study video, add an `annotation` parameter to its `demo` shortcode.

- `text` sets the note. Keep it short and describe the system or test shown.
- `placement` and `mobilePlacement` accept `top-start`, `top-end`, or `inline`. Inline is best for preserving the full picture and the video controls on demonstration pages.
- `visibility` accepts `all`, `desktop`, `mobile`, or `hidden`. The mobile cutoff is 640 px.
- `opacity` overrides the background alpha from 0 to 1. `duration` overrides transition timing in milliseconds. `motion` accepts `slide`, `fade`, or `none`. Reduced-motion preferences suppress the transition.
- For demo shortcodes, use the equivalent parameters with the annotation prefix, such as `annotationPlacement` or `annotationOpacity`. Demo annotations default to inline.
- Shared defaults are in the annotation tokens in `assets/css/portfolio.css`. Development placeholders always show their source label in place of the usual project note.
