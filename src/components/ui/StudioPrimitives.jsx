import React, { useState } from 'react';
import { ChevronDown, ChevronRight, HelpCircle, Loader2 } from 'lucide-react';

/**
 * CloudPulse 2026 — Shared Studio UI Primitives
 * Authoritative implementation of docs/UI_UX_DESIGN_STANDARD.md.
 *
 * Rules enforced by design:
 *  - Legibility floor >= 11px (no 8px/9px/9.5px micro-text)
 *  - Warm-Amber (#f59e0b) strictly for active selections / tabs / filters
 *  - Solid Blue (bg-blue-600 text-white) strictly for enabled primary CTAs
 *  - Full data-feature-id & aria-* forwarding for InnovationHoverExplainer parity
 *  - Zero astral emojis; Lucide SVG icons only
 */

function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

/**
 * StudioShell — Root wrapper for every studio view.
 * Establishes calm macro vertical rhythm and smooth entry transition.
 */
export function StudioShell({ children, className = '', featureId, ...rest }) {
  return (
    <div
      data-cp-primitive="studio-shell"
      data-feature-id={featureId}
      className={cx('cp-studio-shell cp-studio-enter space-y-5 sm:space-y-6', className)}
      {...rest}
    >
      {children}
    </div>
  );
}

/**
 * StudioHeader — Calm, single-row studio title bar with optional badge,
 * collapsible "What is this?" guide drawer, and right-aligned secondary actions.
 */
export function StudioHeader({
  icon: Icon,
  title,
  subtitle,
  badge,
  actions,
  guide,
  guideTitle,
  guideLabel = 'What is this?',
  guideDefaultOpen = false,
  guideFeatureId,
  featureId,
  className = '',
  ...rest
}) {
  const [showGuide, setShowGuide] = useState(Boolean(guideDefaultOpen));

  return (
    <div
      data-cp-primitive="studio-header"
      data-feature-id={featureId}
      className={cx('space-y-3', className)}
      {...rest}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {Icon && (
            <div className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center shrink-0 mt-0.5">
              <Icon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100 leading-snug">
                {title}
              </h2>
              {badge && (
                <span className="inline-flex items-center px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  {badge}
                </span>
              )}
              {guide && (
                <button
                  type="button"
                  data-feature-id={guideFeatureId}
                  aria-expanded={showGuide}
                  onClick={() => setShowGuide((v) => !v)}
                  className={cx(
                    'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors',
                    showGuide
                      ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50'
                  )}
                >
                  <HelpCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>{showGuide ? 'Hide Guide' : guideLabel}</span>
                </button>
              )}
            </div>
            {subtitle && (
              <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {guide && showGuide && (
        <div className="rounded-lg border border-amber-500/35 bg-amber-500/5 px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300 space-y-1.5 leading-relaxed">
          {guideTitle && (
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
              {guideTitle}
            </div>
          )}
          <div>{guide}</div>
        </div>
      )}
    </div>
  );
}

/**
 * StudioCard — Elevated Level-1 or Level-2 section container with optional
 * header bar (icon, title, subtitle, badge, actions) and footer slot.
 */
export function StudioCard({
  title,
  subtitle,
  icon: Icon,
  badge,
  actions,
  footer,
  variant = 'primary',
  padding = 'md',
  featureId,
  className = '',
  bodyClassName = '',
  children,
  ...rest
}) {
  const variantClasses = {
    primary:
      'bg-white dark:bg-[#10141d] border-zinc-200/90 dark:border-zinc-800 shadow-sm dark:shadow-none',
    subtle:
      'bg-zinc-50 dark:bg-[#151a25] border-zinc-200/80 dark:border-zinc-800/80',
    alert:
      'bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/35',
  };

  const paddingClasses = {
    none: '',
    sm: 'p-3.5 sm:p-4',
    md: 'p-4 sm:p-5',
  };

  const hasHeader = Boolean(title || subtitle || Icon || badge || actions);

  return (
    <section
      data-cp-primitive="studio-card"
      data-feature-id={featureId}
      className={cx(
        'cp-studio-card rounded-lg border',
        variantClasses[variant] || variantClasses.primary,
        paddingClasses[padding] || paddingClasses.md,
        className
      )}
      {...rest}
    >
      {hasHeader && (
        <div
          className={cx(
            'flex flex-wrap items-start justify-between gap-3',
            children ? 'mb-4' : ''
          )}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {Icon && (
              <Icon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                {title && (
                  <h3 className="text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100 leading-snug">
                    {title}
                  </h3>
                )}
                {badge && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && (
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {actions && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}

      {children && <div className={cx('space-y-4', bodyClassName)}>{children}</div>}

      {footer && (
        <div className="mt-4 pt-3.5 border-t border-zinc-200/80 dark:border-zinc-800">
          {footer}
        </div>
      )}
    </section>
  );
}

/**
 * SegmentedToggle — Calm, compact segmented mode switcher (Warm-Amber active).
 * Uses role="radiogroup" so it never collides with legacy tablist selectors.
 */
export function SegmentedToggle({
  options = [],
  value,
  onChange,
  hint,
  size = 'md',
  ariaLabel = 'Mode selector',
  featureId,
  className = '',
  ...rest
}) {
  const buttonPadding = size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs';

  return (
    <div
      data-cp-primitive="segmented-toggle-row"
      data-feature-id={featureId}
      className={cx('flex flex-wrap items-center justify-between gap-2.5', className)}
      {...rest}
    >
      <div
        role="radiogroup"
        aria-label={ariaLabel}
        data-cp-primitive="segmented-toggle"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/90 dark:bg-[#0b0f17] p-1"
      >
        {options.map((opt) => {
          const isActive = opt.value === value;
          const OptIcon = opt.icon;
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="radio"
              aria-checked={isActive}
              disabled={Boolean(opt.disabled)}
              title={opt.title}
              data-feature-id={opt.featureId}
              onClick={() => {
                if (!opt.disabled && onChange) onChange(opt.value);
              }}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-md border font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
                buttonPadding,
                isActive
                  ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200 shadow-xs'
                  : 'border-transparent bg-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-white/60 dark:hover:bg-zinc-800/60'
              )}
            >
              {OptIcon && (
                <OptIcon
                  className={cx(
                    'w-3.5 h-3.5 shrink-0',
                    isActive
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  )}
                />
              )}
              <span>{opt.label}</span>
              {opt.badge !== undefined && opt.badge !== null && (
                <span
                  className={cx(
                    'px-1.5 py-0.5 rounded text-[11px] font-semibold leading-none',
                    isActive
                      ? 'bg-amber-500/20 text-amber-900 dark:text-amber-200'
                      : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                  )}
                >
                  {opt.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {hint && (
        <span className="text-xs text-zinc-500 dark:text-zinc-400 leading-snug">
          {hint}
        </span>
      )}
    </div>
  );
}

/**
 * CollapsibleStrip — Compact 1-line disclosure bar for presets, bundles, or
 * reference guides. Collapsed by default to keep initial studios uncluttered.
 */
export function CollapsibleStrip({
  label,
  summary,
  icon: Icon,
  count,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  featureId,
  className = '',
  children,
  ...rest
}) {
  const [internalOpen, setInternalOpen] = useState(Boolean(defaultOpen));
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? Boolean(controlledOpen) : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (!isControlled) setInternalOpen(next);
    if (onOpenChange) onOpenChange(next);
  };

  return (
    <div
      data-cp-primitive="collapsible-strip"
      className={cx(
        'rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#131823]',
        className
      )}
      {...rest}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        data-feature-id={featureId}
        onClick={toggle}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer hover:bg-zinc-100/70 dark:hover:bg-zinc-800/40 transition-colors rounded-lg"
      >
        <div className="flex items-center gap-2 min-w-0">
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
          )}
          {Icon && (
            <Icon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          )}
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            {label}
          </span>
          {count !== undefined && count !== null && (
            <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
              {count}
            </span>
          )}
          {badge && (
            <span className="px-1.5 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {badge}
            </span>
          )}
        </div>
        {summary && (
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
            {summary}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80 space-y-2.5">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * KpiStrip — Responsive horizontal grid of KpiTiles (capped at 4-5 columns).
 */
export function KpiStrip({ columns = 4, children, className = '', ...rest }) {
  const colClasses = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-3',
    4: 'grid-cols-2 sm:grid-cols-4',
    5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5',
  };

  return (
    <div
      data-cp-primitive="kpi-strip"
      className={cx('grid gap-3', colClasses[columns] || colClasses[4], className)}
      {...rest}
    >
      {children}
    </div>
  );
}

/**
 * KpiTile — Calm telemetry metric tile.
 * Renders as a static <div> when passive, or a <button> with Warm-Amber active
 * state when onClick is provided (interactive filter tile).
 */
export function KpiTile({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'neutral',
  active = false,
  onClick,
  featureId,
  className = '',
  ...rest
}) {
  const valueToneClasses = {
    neutral: 'text-zinc-900 dark:text-zinc-100',
    success: 'text-emerald-700 dark:text-emerald-300',
    warning: 'text-amber-700 dark:text-amber-300',
    danger: 'text-red-700 dark:text-red-300',
    info: 'text-blue-700 dark:text-blue-300',
  };

  const isInteractive = typeof onClick === 'function';
  const Tag = isInteractive ? 'button' : 'div';

  return (
    <Tag
      type={isInteractive ? 'button' : undefined}
      onClick={onClick}
      aria-pressed={isInteractive ? active : undefined}
      data-cp-primitive="kpi-tile"
      data-feature-id={featureId}
      className={cx(
        'text-left rounded-lg border px-3.5 py-3 transition-colors space-y-1',
        active
          ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/15'
          : 'border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-[#141925]',
        isInteractive &&
          !active &&
          'cursor-pointer hover:border-amber-500/50 hover:bg-white dark:hover:bg-[#181f2e]',
        isInteractive && active && 'cursor-pointer',
        className
      )}
      {...rest}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 truncate">
          {label}
        </span>
        {Icon && (
          <Icon
            className={cx(
              'w-3.5 h-3.5 shrink-0',
              active
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-zinc-400 dark:text-zinc-500'
            )}
          />
        )}
      </div>
      <div
        className={cx(
          'text-base font-bold font-mono tabular-nums leading-tight truncate',
          valueToneClasses[tone] || valueToneClasses.neutral
        )}
      >
        {value}
      </div>
      {sublabel && (
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate leading-snug">
          {sublabel}
        </div>
      )}
    </Tag>
  );
}

/**
 * ActionFooter — Bottom-of-form CTA bar.
 * Places live hint/secondary controls on the left and the single primary CTA on the right.
 */
export function ActionFooter({
  hint,
  secondaryActions,
  primaryAction,
  children,
  className = '',
  ...rest
}) {
  return (
    <div
      data-cp-primitive="action-footer"
      className={cx(
        'flex flex-wrap items-center justify-between gap-3 pt-3.5 mt-4 border-t border-zinc-200/80 dark:border-zinc-800',
        className
      )}
      {...rest}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        {secondaryActions}
        {hint && (
          <span className="text-xs text-zinc-500 dark:text-zinc-400 leading-snug">
            {hint}
          </span>
        )}
        {children}
      </div>

      {primaryAction && (
        <div className="flex flex-wrap items-center gap-2 shrink-0 ml-auto">
          {primaryAction}
        </div>
      )}
    </div>
  );
}

/**
 * PrimaryButton — Solid Blue enabled primary CTA (drops to neutral when disabled).
 */
export function PrimaryButton({
  children,
  icon: Icon,
  loading = false,
  disabled = false,
  size = 'md',
  featureId,
  className = '',
  type = 'button',
  ...rest
}) {
  const sizeClasses =
    size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-[13px]';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      data-cp-primitive="primary-button"
      data-feature-id={featureId}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-md border border-blue-700 bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer transition-colors disabled:cursor-not-allowed',
        sizeClasses,
        className
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : (
        Icon && <Icon className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{children}</span>
    </button>
  );
}

/**
 * SecondaryButton — Calm neutral operational button (Warm-Amber when active).
 */
export function SecondaryButton({
  children,
  icon: Icon,
  loading = false,
  disabled = false,
  active = false,
  size = 'md',
  featureId,
  className = '',
  type = 'button',
  ...rest
}) {
  const sizeClasses =
    size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-1.5 text-xs';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-pressed={active || undefined}
      data-cp-primitive="secondary-button"
      data-feature-id={featureId}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-md border font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        sizeClasses,
        active
          ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
          : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50',
        className
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : (
        Icon && (
          <Icon
            className={cx(
              'w-3.5 h-3.5 shrink-0',
              active
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-zinc-500 dark:text-zinc-400'
            )}
          />
        )
      )}
      <span>{children}</span>
    </button>
  );
}
