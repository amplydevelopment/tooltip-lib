import tippy, {
  Instance as TippyInstance,
  Props as TippyProps,
} from "tippy.js";
import "tippy.js/dist/tippy.css";
import "tippy.js/animations/scale.css";
import "tippy.js/animations/shift-away.css";
import "tippy.js/animations/shift-toward.css";
import { z } from "zod";

// ============================================================================
// Zod Schemas for Validation
// ============================================================================

export const PlacementSchema = z.enum([
  "top",
  "top-start",
  "top-end",
  "bottom",
  "bottom-start",
  "bottom-end",
  "left",
  "left-start",
  "left-end",
  "right",
  "right-start",
  "right-end",
]);

export const AnimationSchema = z.enum([
  "fade",
  "scale",
  "shift-away",
  "shift-toward",
]);

export const TriggerSchema = z.enum([
  "hover",
  "click",
  "focus",
  "manual",
]);

export const ThemeSchema = z.enum(["dark", "light"]);

export const TooltipOptionsSchema = z.object({
  text: z.string().optional(),
  html: z.string().optional(),
  placement: PlacementSchema.default("top"),
  offset: z.number().min(0).max(100).default(10),
  theme: ThemeSchema.default("dark"),
  arrow: z.boolean().default(true),
  maxWidth: z.number().min(50).max(1000).default(350),
  animation: AnimationSchema.default("fade"),
  duration: z.number().min(0).max(2000).default(200),
  delay: z.number().min(0).max(5000).default(0),
  trigger: TriggerSchema.default("hover"),
  interactive: z.boolean().default(false),
  hideOnClick: z.boolean().default(true),
});

// ============================================================================
// Types
// ============================================================================

export type Placement = z.infer<typeof PlacementSchema>;
export type Animation = z.infer<typeof AnimationSchema>;
export type Trigger = z.infer<typeof TriggerSchema>;
export type Theme = z.infer<typeof ThemeSchema>;
export type TooltipOptions = z.infer<
  typeof TooltipOptionsSchema
>;
export type TooltipOptionsInput = z.input<
  typeof TooltipOptionsSchema
>;

export interface TooltipElement extends HTMLElement {
  _amplyTooltip?: TippyInstance;
}

export interface ValidationSuccess {
  success: true;
  data: TooltipOptions;
}

export interface ValidationError {
  success: false;
  error: string;
}

export type ValidationResult =
  | ValidationSuccess
  | ValidationError;

export interface InitResult {
  instance?: TippyInstance;
  error?: string;
}

export interface InitAllResult {
  initialized: number;
  errors: number;
}

// ============================================================================
// Attribute Prefix
// ============================================================================

const ATTR_PREFIX = "amply-tooltip";

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Decode HTML entities in a string
 * This allows users to safely use quotes and special characters in attributes
 * Example: &lt;strong&gt;Bold&lt;/strong&gt; → <strong>Bold</strong>
 */
export function decodeHtmlEntities(text: string): string {
  const entities: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&#x27;": "'",
    "&apos;": "'",
    "&#x2F;": "/",
    "&#47;": "/",
    "&nbsp;": " ",
  };

  return text.replace(
    /&(?:amp|lt|gt|quot|apos|nbsp|#39|#x27|#x2F|#47);/gi,
    (match) => entities[match.toLowerCase()] || match
  );
}

/**
 * Parse boolean attribute value
 */
function parseBoolean(
  value: string | null,
  defaultValue: boolean = false
): boolean {
  if (value === null || value === undefined)
    return defaultValue;
  if (value === "" || value === "true") return true;
  if (value === "false") return false;
  return defaultValue;
}

/**
 * Parse number attribute value
 */
function parseNumber(
  value: string | null,
  defaultValue: number | undefined
): number | undefined {
  if (value === null || value === undefined)
    return defaultValue;
  const num = parseInt(value, 10);
  return isNaN(num) ? defaultValue : num;
}

/**
 * Map trigger attribute to tippy trigger
 */
function mapTrigger(trigger: Trigger): string {
  const triggerMap: Record<Trigger, string> = {
    hover: "mouseenter focus",
    click: "click",
    focus: "focus",
    manual: "manual",
  };
  return triggerMap[trigger] || "mouseenter focus";
}

/**
 * Extract options from element attributes
 */
function extractOptionsFromElement(
  element: HTMLElement
): Partial<TooltipOptionsInput> {
  const attr = (name: string): string | null =>
    element.getAttribute(`${ATTR_PREFIX}-${name}`);

  // Get HTML content and decode entities if present
  const htmlAttr = attr("html");
  const decodedHtml = htmlAttr
    ? decodeHtmlEntities(htmlAttr)
    : undefined;

  return {
    text: attr("text") || undefined,
    html: decodedHtml,
    placement:
      (attr("placement") as Placement) || undefined,
    offset: parseNumber(attr("offset"), undefined),
    theme: (attr("theme") as Theme) || undefined,
    arrow:
      attr("arrow") !== null
        ? parseBoolean(attr("arrow"), true)
        : undefined,
    maxWidth: parseNumber(attr("max-width"), undefined),
    animation:
      (attr("animation") as Animation) || undefined,
    duration: parseNumber(attr("duration"), undefined),
    delay: parseNumber(attr("delay"), undefined),
    trigger: (attr("trigger") as Trigger) || undefined,
    interactive:
      attr("interactive") !== null
        ? parseBoolean(attr("interactive"), false)
        : undefined,
    hideOnClick:
      attr("hide-on-click") !== null
        ? parseBoolean(attr("hide-on-click"), true)
        : undefined,
  };
}

/**
 * Remove undefined values from object
 */
function cleanObject<T extends Record<string, unknown>>(
  obj: T
): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined)
  ) as Partial<T>;
}

// ============================================================================
// Core Functions
// ============================================================================

/**
 * Validate and parse tooltip options
 */
export function validateOptions(
  rawOptions: Partial<TooltipOptionsInput>
): ValidationResult {
  try {
    const cleaned = cleanObject(rawOptions);
    const validated = TooltipOptionsSchema.parse(cleaned);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.issues || [];
      const messages = issues.map(
        (e) => `${String(e.path.join("."))}: ${e.message}`
      );
      return { success: false, error: messages.join(", ") };
    }
    return {
      success: false,
      error: "Unknown validation error",
    };
  }
}

/**
 * Create tippy options from validated options
 */
function createTippyOptions(
  options: TooltipOptions
): Partial<TippyProps> {
  const content = options.html || options.text || "";

  return {
    content,
    allowHTML: !!options.html,
    placement: options.placement,
    offset: [0, options.offset],
    theme: options.theme === "light" ? "light" : "",
    arrow: options.arrow,
    maxWidth: options.maxWidth,
    animation: options.animation,
    duration: options.duration,
    delay: [options.delay, 0],
    trigger: mapTrigger(options.trigger),
    interactive: options.interactive,
    hideOnClick: options.hideOnClick,
  };
}

/**
 * Initialize a single tooltip on an element
 */
export function initTooltip(
  element: TooltipElement,
  overrides: Partial<TooltipOptionsInput> = {}
): InitResult {
  // Skip if already initialized
  if (element._amplyTooltip) {
    return { instance: element._amplyTooltip };
  }

  // Extract options from attributes
  const attrOptions = extractOptionsFromElement(element);

  // Merge with overrides
  const rawOptions: Partial<TooltipOptionsInput> = {
    ...attrOptions,
    ...cleanObject(overrides),
  };

  // Validate
  const validation = validateOptions(rawOptions);
  if (!validation.success) {
    console.warn(
      `[amply-tooltip] Invalid options on element:`,
      element,
      validation.error
    );
    return { error: validation.error };
  }

  // Check for content
  if (!validation.data.text && !validation.data.html) {
    console.warn(
      `[amply-tooltip] No content specified for element:`,
      element
    );
    return {
      error:
        "No content specified (use amply-tooltip-text or amply-tooltip-html)",
    };
  }

  // Create tippy instance
  const tippyOptions = createTippyOptions(validation.data);
  const instance = tippy(element, tippyOptions);

  // Store reference
  element._amplyTooltip = instance;

  return { instance };
}

/**
 * Initialize all tooltips in a container
 */
export function initAllTooltips(
  container: Document | HTMLElement = document
): InitAllResult {
  const elements =
    container.querySelectorAll<TooltipElement>(
      `[${ATTR_PREFIX}]`
    );
  let initialized = 0;
  let errors = 0;

  elements.forEach((element) => {
    const result = initTooltip(element);
    if (result.instance) {
      initialized++;
    } else {
      errors++;
    }
  });

  console.log(
    `[amply-tooltip] Initialized ${initialized} tooltips${
      errors > 0 ? `, ${errors} errors` : ""
    }`
  );

  return { initialized, errors };
}

/**
 * Destroy tooltip on an element
 */
export function destroyTooltip(
  element: TooltipElement
): void {
  if (element._amplyTooltip) {
    element._amplyTooltip.destroy();
    delete element._amplyTooltip;
  }
}

/**
 * Destroy all tooltips in a container
 */
export function destroyAllTooltips(
  container: Document | HTMLElement = document
): void {
  const elements =
    container.querySelectorAll<TooltipElement>(
      `[${ATTR_PREFIX}]`
    );
  elements.forEach(destroyTooltip);
}

/**
 * Refresh tooltip (re-read attributes)
 */
export function refreshTooltip(
  element: TooltipElement
): InitResult {
  destroyTooltip(element);
  return initTooltip(element);
}

// ============================================================================
// Auto-initialization
// ============================================================================

/**
 * Auto-initialize on DOM ready
 */
function autoInit(): void {
  if (
    typeof window !== "undefined" &&
    typeof document !== "undefined"
  ) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () =>
        initAllTooltips()
      );
    } else {
      // DOM already loaded
      initAllTooltips();
    }
  }
}

// Run auto-init
autoInit();

// ============================================================================
// Exports
// ============================================================================

// Export schemas for external validation
export const schemas = {
  TooltipOptionsSchema,
  PlacementSchema,
  AnimationSchema,
  TriggerSchema,
  ThemeSchema,
};

// Re-export tippy for advanced usage
export { tippy };
export type { TippyInstance, TippyProps };

// Default export
const amplyTooltip = {
  init: initAllTooltips,
  initTooltip,
  destroyTooltip,
  destroyAllTooltips,
  refreshTooltip,
  validateOptions,
  decodeHtmlEntities,
  schemas,
};

export default amplyTooltip;
