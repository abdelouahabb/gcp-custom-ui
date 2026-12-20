# CloudPulse 2026 — UI/UX Design Standard

> **Status**: Authoritative Standard (v1.0)
> **Primitives**: [StudioPrimitives.jsx](../src/components/ui/StudioPrimitives.jsx)
> **Global Tokens**: [src/index.css](../src/index.css) · [tailwind.config.js](../tailwind.config.js)

Every studio, modal, drawer, and workbench in CloudPulse 2026 MUST follow this specification so the entire platform reads as **one calm, spacious, enterprise-grade infrastructure console** (inspired by Google Cloud Console, Linear, and Cloudflare Zero-Trust) rather than a patchwork of crowded panels.

---

## 1. Typography & Legibility Floor

**Hard Ban**: `text-[8px]`, `text-[8.5px]`, `text-[9px]`, and `text-[9.5px]` are **strictly forbidden** for any readable UI text, labels, badges, or table cells. `src/index.css` enforces an `11px` floor inside `#cloudpulse-main-workspace` as a safety net, and all new/refactored components must use the scale below.

| Role | Tailwind Classes | Computed Size | Usage |
| :--- | :--- | :--- | :--- |
| **Studio / Page Title** | `text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100` | `16px–18px` | Top-level studio header (`<h1>` / `<h2>`) |
| **Section Title** | `text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100` | `14px` | Major `StudioCard` headings (`<h3>`) |
| **Card / Group Title** | `text-xs font-bold text-zinc-900 dark:text-zinc-100` | `12px–13px` | Nested cards, result panels, form groups (`<h4>`) |
| **Body / Description** | `text-xs sm:text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400` | `12px–13.5px` | Subtitles, guides, explanations, empty states |
| **Form Label / Table Header** | `text-xs font-semibold text-zinc-700 dark:text-zinc-300` or `text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400` | `11px–12px` | Input labels, column headers, KPI labels |
| **Micro-Badge / Tag / Keycap** | `text-[11px] font-semibold` | `11px` (floor) | Status pills, engine tags, counts, shortcuts |
| **Telemetry / CLI / SQL / IDs** | `font-mono tabular-nums text-xs` | `12px` | Project IDs, permissions, latencies, YAML, HCL |

- **Font families**: Inter / Plus Jakarta Sans for all UI chrome; JetBrains Mono (`font-mono`) strictly for code, CLI commands, SQL, logs, resource URIs, and tabular metrics (`tabular-nums`).

---

## 2. Spacing & Breathing Room

No screen should ever feel like an 8am commuter train. Use a clear **2-tier Gestalt rhythm**: tight grouping *inside* a logical unit, generous breathing room *between* distinct sections.

| Context | Standard Spacing | Notes |
| :--- | :--- | :--- |
| **Outer Studio Shell** | `space-y-5 sm:space-y-6` | Use `<StudioShell>` as the root wrapper of every studio |
| **Section Card Padding** | `p-4 sm:p-5` (`StudioCard` default) | Never `p-1.5` or `p-2` on primary cards |
| **Nested Sub-Card Padding** | `p-3.5 sm:p-4` | Recessed items inside a `StudioCard` |
| **Form Field & Grid Gaps** | `gap-3 sm:gap-4` | Keeps inputs, labels, and dropdowns cleanly separated |
| **Inline Button Groups** | `gap-2` (`flex-wrap items-center`) | Prevents button collisions on narrow viewports |

### Max Density Guardrails
1. **One Compact Control Bar Above Workspace**: Never stack 3–4 rows of preset chips, workload bundles, and banners above the main form. Collapse secondary presets, examples, and onboarding copy into `<CollapsibleStrip />` (`defaultOpen={false}`).
2. **KPI Row Cap**: Maximum **4–5 KPI tiles** per row (`grid-cols-2 sm:grid-cols-4` or `lg:grid-cols-5`), and maximum **2–3 text lines** per tile (label, value, optional short sublabel).
3. **Mermaid Diagrams**: Always render `<MermaidArchitectureDiagram defaultExpanded={false} />` so graphs stay collapsed into a 1-line bar until explicitly expanded.
4. **Header Action Cap**: Keep at most **2–3 secondary actions** in `<StudioHeader actions={...} />`. Put execution CTAs at the bottom of the form via `<ActionFooter />`, not crammed into the title bar.

---

## 3. Radii & Surface Elevation

Use the 3-level neutral surface hierarchy (works identically in Light Mode and Dark Mode):

| Elevation | Light Mode | Dark Mode | Radius | Component |
| :--- | :--- | :--- | :--- | :--- |
| **Level 0 — Canvas** | `#f4f6f9` | `#090b10` | — | Workspace backdrop (`--cp-bg-canvas`) |
| **Level 1 — Primary Card** | `#ffffff`, `border-zinc-200/90` | `#10141d`, `border-zinc-800` | `rounded-lg` (`8px`) | `<StudioCard variant="primary">` |
| **Level 2 — Nested / Recessed** | `#f8fafc`, `border-zinc-200/80` | `#151a25`, `border-zinc-800/80` | `rounded-md` (`6px`) | `<StudioCard variant="subtle">`, `<CollapsibleStrip>`, `<KpiTile>` |
| **Controls — Buttons & Inputs** | `#ffffff`, `border-zinc-300` | `#1a2130` / `#07090d`, `border-zinc-700` | `rounded-md` (`6px`) | `<PrimaryButton>`, `<SecondaryButton>`, inputs |
| **Tags & Status Badges** | Semantic 10–15% tint + 30% border | Semantic 15% tint + 35% border | `rounded` (`4px`) | Technical badges (`rounded-full` only for status dots) |

- **No multi-stop rainbow gradients** on cards, headers, or banners. Solid surfaces with crisp `1px` borders only.

---

## 4. Color & Interaction Discipline

1. **Warm-Amber (`#f59e0b` / `amber-500`) — Selection & Navigation ONLY**:
   - Active studio tabs, active `<SegmentedToggle>` option, active `<KpiTile>` filter, selected preset chip, and left navigation rail indicator.
   - Pattern: `border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200`.
2. **Solid Blue (`bg-blue-600 hover:bg-blue-700 text-white`) — Enabled Primary CTA ONLY**:
   - Strictly **one** primary execution CTA per form or section (e.g., *Analyze*, *Run Preflight*, *Diagnose*).
   - When `disabled`, primary CTAs drop to muted neutral zinc (`bg-zinc-200 dark:bg-zinc-800 text-zinc-500`), never faded blue.
   - Never use `bg-emerald-600`, `bg-purple-600`, `bg-indigo-600`, `bg-teal-600`, or `bg-amber-600` for general action buttons.
3. **Semantic Status Colors (Information & Destructive Actions Only)**:
   - **Healthy / Allow / Pass**: `emerald` (`text-emerald-700 dark:text-emerald-300`, `bg-emerald-500/10`, `border-emerald-500/30`).
   - **Warning / Caution / Partial**: `amber` (`text-amber-800 dark:text-amber-300`, `bg-amber-500/10`, `border-amber-500/30`).
   - **Error / Deny / Destructive**: `red` (`text-red-700 dark:text-red-300`, `bg-red-500/10`, `border-red-500/30`). Solid `bg-red-600 text-white` is reserved exclusively for confirmed destructive actions.
4. **Zero Astral Emojis**: Use `lucide-react` SVG icons exclusively (`w-3.5 h-3.5` in buttons/badges, `w-4 h-4` in headers/cards).
5. **Preserve `data-feature-id`**: Every interactive control with a curated hover explainer in `InnovationHoverExplainer` MUST keep its exact `data-feature-id`. All primitives in `StudioPrimitives.jsx` forward `featureId` / `data-feature-id` directly onto the underlying `<button>` or container.

---

## 5. Canonical Component Patterns (`StudioPrimitives.jsx`)

Import shared primitives from `./ui/StudioPrimitives` (or `../components/ui/StudioPrimitives`):

```jsx
import {
  StudioShell,
  StudioHeader,
  StudioCard,
  SegmentedToggle,
  CollapsibleStrip,
  KpiStrip,
  KpiTile,
  ActionFooter,
  PrimaryButton,
  SecondaryButton,
} from './ui/StudioPrimitives';
```

### 5.1 Studio Header Bar (`<StudioHeader />`)
- Single clean horizontal row (`flex-wrap items-start justify-between gap-3`).
- Left: Icon badge (`w-8 h-8`), Studio Title, optional status badge, concise 1-line subtitle, and optional `"What is this?"` toggle (renders an expandable guide drawer below the header when clicked).
- Right: 1–3 compact `<SecondaryButton>` actions (e.g., *Harvest 7d*, *Refresh*, *Export .md*).

### 5.2 Compact Segmented Toggle (`<SegmentedToggle />`)
- Replaces oversized 2-column mode cards (e.g., Regex vs Gemini 4 LLM, Live vs Snapshot).
- Compact inline pill rail (`role="radiogroup"`) with Warm-Amber active highlight and an optional muted right-aligned helper caption (`hint`).
- Supports per-option `featureId` so hover explainers remain wired.

### 5.3 Collapsible Presets & Bundles Strip (`<CollapsibleStrip />`)
- Keeps secondary scenario presets, workload bundles, and reference guides collapsed to a calm 1-line disclosure bar by default (`defaultOpen={false}`).
- Shows an icon, label, optional item `count` badge, and short `summary` while collapsed; expands smoothly on click.

### 5.4 Bottom-of-Form Primary CTA Bar (`<ActionFooter />`)
- Anchors primary execution actions consistently at the bottom of every form card (`border-t pt-3.5 mt-4`).
- Left: concise live status hint or secondary utility buttons.
- Right: single solid-blue `<PrimaryButton>` (with automatic `Loader2` spinner when `loading={true}`).

### 5.5 Unified KPI Metric Strip (`<KpiStrip />` + `<KpiTile />`)
- Responsive 2/4/5-column grid (`columns={4}` default) with `tabular-nums` monospace values.
- Passive tiles render as static `<div>` elements; interactive filter tiles (`onClick` passed) render as `<button type="button">` with a Warm-Amber active ring when `active={true}`.

---

## 6. Wave 2 Adoption & QA Checklist

Before marking any studio refactor complete:
- [ ] Zero `text-[8px]`, `text-[9px]`, or `text-[9.5px]` classes remain in the file.
- [ ] Root container uses `<StudioShell>` and `<StudioHeader>` (with `"What is this?"` guide collapsed by default).
- [ ] Mode/engine switchers use `<SegmentedToggle>` (Warm-Amber active state).
- [ ] Preset/bundle strips (> 4 chips) live inside `<CollapsibleStrip defaultOpen={false}>`.
- [ ] Form execution button uses `<ActionFooter>` + `<PrimaryButton>` (solid blue when enabled, neutral when disabled).
- [ ] Zero astral emojis; all icons from `lucide-react`.
- [ ] All existing `data-feature-id` attributes preserved and verified via `npm run check` + `npm run build`.
