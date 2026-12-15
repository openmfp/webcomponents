import { registerIllustration } from './register-illustration';
import { getIllustrationDataSync } from '@ui5/webcomponents-base/dist/asset-registries/Illustrations.js';
import { describe, expect, it } from 'vitest';

describe('registerIllustration', () => {
  it('registers the SVG in the shared UI5 registry, sized for every variant without its own SVG', () => {
    const dotSvg = '<svg width="45" height="45" viewBox="0 0 1 1"></svg>';

    registerIllustration('myapp/NoTenants', {
      svg: '<svg width=10 height=\'5\' viewBox="0 0 4 3"><path/></svg>',
      dotSvg,
    });

    expect(getIllustrationDataSync('myapp/NoTenants')).toMatchObject({
      sceneSvg: '<svg width="320" height="240" viewBox="0 0 4 3"><path/></svg>',
      dialogSvg:
        '<svg width="160" height="160" viewBox="0 0 4 3"><path/></svg>',
      spotSvg: '<svg width="128" height="128" viewBox="0 0 4 3"><path/></svg>',
      dotSvg,
    });
  });

  it.each(['NoTenants', 'myapp/', 'a/b/c'])(
    'rejects the name "%s" without the set/Name format',
    (name) => {
      expect(() => registerIllustration(name, { svg: '<svg></svg>' })).toThrow(
        'set/Name',
      );
    },
  );

  it('rejects an illustration without an SVG for every size', () => {
    expect(() =>
      registerIllustration('myapp/Partial', { sceneSvg: '<svg></svg>' }),
    ).toThrow('needs "svg"');
  });

  it('rejects an svg without a viewBox', () => {
    expect(() =>
      registerIllustration('myapp/NoViewBox', {
        svg: '<svg width="320" height="240"><path/></svg>',
      }),
    ).toThrow('viewBox');
  });
});
