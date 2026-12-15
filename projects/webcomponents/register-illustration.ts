import { unsafeRegisterIllustration } from '@ui5/webcomponents-base/dist/asset-registries/Illustrations.js';

export interface IllustrationSvgs {
  /** Needs a `viewBox`; sized to every variant that has no SVG of its own. */
  svg?: string;
  sceneSvg?: string;
  dialogSvg?: string;
  spotSvg?: string;
  dotSvg?: string;
}

type Variant = 'sceneSvg' | 'dialogSvg' | 'spotSvg' | 'dotSvg';

// Sizes of the SAP illustrations: UI5 renders each SVG at its own width/height.
const VARIANT_SIZES: Record<Variant, [number, number]> = {
  sceneSvg: [320, 240],
  dialogSvg: [160, 160],
  spotSvg: [128, 128],
  dotSvg: [45, 45],
};

const NO_TEXT = { key: '', defaultText: '' };

function withSize(svg: string, [width, height]: [number, number]): string {
  return svg.replace(/<svg\b[^>]*>/i, (tag) =>
    tag
      .replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/^<svg/i, `<svg width="${width}" height="${height}"`),
  );
}

/**
 * Registers an SVG illustration in the UI5 illustration registry shared by
 * the page, so hosts without a build step can use custom illustrations.
 * Thin wrapper around UI5's `unsafeRegisterIllustration`: the SVG is not
 * sanitized, pass trusted content only. See
 * https://ui5.github.io/webcomponents/docs/advanced/using-custom-illustrations/#unsaferegisterillustration
 */
export function registerIllustration(
  name: string,
  data: IllustrationSvgs,
): void {
  const [set, illustrationName, ...rest] = name.split('/');
  if (!set || !illustrationName || rest.length) {
    throw new Error(
      `Invalid illustration name "${name}": use the "set/Name" format, for example "myapp/NoTenants".`,
    );
  }

  if (data.svg && !/<svg\b[^>]*\sviewBox\s*=/i.test(data.svg)) {
    throw new Error(
      `Illustration "${name}" "svg" needs a "viewBox" so it scales to every size; add one or pass "sceneSvg", "dialogSvg", "spotSvg" and "dotSvg" with their own sizes.`,
    );
  }

  const variants = {} as Record<Variant, string>;
  for (const variant of Object.keys(VARIANT_SIZES) as Variant[]) {
    const svg =
      data[variant] ?? (data.svg && withSize(data.svg, VARIANT_SIZES[variant]));
    if (!svg) {
      throw new Error(
        `Illustration "${name}" needs "svg" or all of "sceneSvg", "dialogSvg", "spotSvg" and "dotSvg".`,
      );
    }
    variants[variant] = svg;
  }

  unsafeRegisterIllustration(illustrationName, {
    set,
    ...variants,
    title: NO_TEXT,
    subtitle: NO_TEXT,
  });
}
