import type { AfterRequest } from '../../../data-fetch-table';
import { CardConfig } from '../../models';
import {
  addComponentToRegistry,
  resetDashboardCardRegistry,
} from './dashboard-card-registry';
import { mountAngularCard } from './mount-angular-card';
import {
  ChangeDetectorRef,
  Component,
  EffectCleanupRegisterFn,
  ViewContainerRef,
  input,
} from '@angular/core';

@Component({
  selector: 'mfp-test-angular-card',
  standalone: true,
  template: '<span>angular card</span>',
})
class TestAngularCard {
  title = input<string>();
  count = input<number>();
  afterRequest = input<AfterRequest>();
}

@Component({
  selector: 'mfp-test-sizing-card',
  standalone: true,
  template: '<span>sizing card</span>',
})
class TestSizingCard {
  contentHeight = input<number | undefined>(undefined);
}

function makeCleanup(): {
  onCleanup: EffectCleanupRegisterFn;
  runCleanup: () => void;
} {
  let registered: (() => void) | undefined;
  return {
    onCleanup: (fn) => {
      registered = fn;
    },
    runCleanup: () => registered?.(),
  };
}

function makeMockVcr(): {
  vcr: ViewContainerRef;
  instance: object;
  setInput: ReturnType<typeof vi.fn>;
  clear: ReturnType<typeof vi.fn>;
} {
  const setInput = vi.fn();
  const detectChanges = vi.fn();
  const componentRef = {
    instance: { onCardAction: vi.fn() },
    setInput,
    changeDetectorRef: { detectChanges } as unknown as ChangeDetectorRef,
  };
  const clear = vi.fn();
  const host = document.createElement('div');
  Object.defineProperty(host, 'clientHeight', {
    configurable: true,
    value: 260,
  });
  const vcr = {
    createComponent: vi.fn(() => componentRef),
    element: { nativeElement: host },
    clear,
  } as unknown as ViewContainerRef;
  return { vcr, instance: componentRef.instance, setInput, clear };
}

function makeCfg(overrides: Partial<CardConfig> = {}): CardConfig {
  return {
    id: 'card-1',
    component: 'mfp-test-angular-card',
    type: 'angular',
    shownByDefault: true,
    addable: true,
    ...overrides,
  };
}

describe('mountAngularCard', () => {
  beforeEach(() => {
    resetDashboardCardRegistry();
    addComponentToRegistry([TestAngularCard]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetDashboardCardRegistry();
  });

  it('creates the registered Angular component in the host', () => {
    const { vcr } = makeMockVcr();
    const { onCleanup } = makeCleanup();
    mountAngularCard(makeCfg(), vcr, onCleanup);

    expect(
      vcr.createComponent as ReturnType<typeof vi.fn>,
    ).toHaveBeenCalledWith(TestAngularCard);
  });

  it('applies component inputs and installs the supplied response adapter', () => {
    const { vcr, setInput } = makeMockVcr();
    const { onCleanup } = makeCleanup();
    const cardHook = vi.fn<AfterRequest>();
    const afterRequestAdapter = vi.fn<AfterRequest>();
    mountAngularCard(
      makeCfg({
        componentInputs: {
          title: 'Pods',
          count: 3,
          afterRequest: cardHook,
        },
      }),
      vcr,
      onCleanup,
      undefined,
      undefined,
      afterRequestAdapter,
    );

    expect(setInput).toHaveBeenCalledWith('title', 'Pods');
    expect(setInput).toHaveBeenCalledWith('count', 3);
    expect(setInput).toHaveBeenLastCalledWith(
      'afterRequest',
      afterRequestAdapter,
    );
  });

  it('warns and skips unknown inputs in dev mode', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
    const { vcr, setInput } = makeMockVcr();
    const { onCleanup } = makeCleanup();

    mountAngularCard(
      makeCfg({ componentInputs: { unknownProp: 'x' } }),
      vcr,
      onCleanup,
    );

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('unknownProp'),
    );
    expect(setInput).not.toHaveBeenCalled();
  });

  it('skips the response hook for an Angular component without the input', () => {
    addComponentToRegistry([TestSizingCard]);
    const { vcr, setInput } = makeMockVcr();
    const { onCleanup, runCleanup } = makeCleanup();
    mountAngularCard(
      makeCfg({ component: 'mfp-test-sizing-card' }),
      vcr,
      onCleanup,
      undefined,
      undefined,
      vi.fn(),
    );
    expect(setInput).not.toHaveBeenCalledWith(
      'afterRequest',
      expect.anything(),
    );
    runCleanup();
  });

  it('reports the component instance through onMounted', () => {
    const { vcr, instance } = makeMockVcr();
    const { onCleanup } = makeCleanup();
    const onMounted = vi.fn();

    mountAngularCard(makeCfg(), vcr, onCleanup, onMounted);

    expect(onMounted).toHaveBeenCalledWith(instance);
  });

  it('clears the host on cleanup', () => {
    const { vcr, clear } = makeMockVcr();
    const { onCleanup, runCleanup } = makeCleanup();
    mountAngularCard(makeCfg(), vcr, onCleanup);

    runCleanup();

    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('warns and returns without creating a component when selector is not registered', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(vi.fn());
    const { vcr } = makeMockVcr();
    const { onCleanup } = makeCleanup();

    mountAngularCard(makeCfg({ component: 'unknown-card' }), vcr, onCleanup);

    expect(
      vcr.createComponent as ReturnType<typeof vi.fn>,
    ).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('"unknown-card" is not registered'),
    );
  });

  describe('contentHeight', () => {
    it('hands the slot height to a card that declares the input', () => {
      addComponentToRegistry([TestSizingCard]);
      const { vcr, setInput } = makeMockVcr();
      const { onCleanup } = makeCleanup();

      mountAngularCard(
        makeCfg({ component: 'mfp-test-sizing-card' }),
        vcr,
        onCleanup,
      );

      expect(setInput).toHaveBeenCalledWith('contentHeight', 260);
    });

    it('leaves contentHeight unset when the card sizes to its content', () => {
      addComponentToRegistry([TestSizingCard]);
      const { vcr, setInput } = makeMockVcr();
      const { onCleanup } = makeCleanup();

      mountAngularCard(
        {
          ...makeCfg({ component: 'mfp-test-sizing-card' }),
          autoHeight: () => true,
        },
        vcr,
        onCleanup,
      );

      expect(setInput).not.toHaveBeenCalledWith(
        'contentHeight',
        expect.anything(),
      );
    });

    it('follows a switch between a fixed height and content height without remounting', () => {
      addComponentToRegistry([TestSizingCard]);
      const { vcr, setInput } = makeMockVcr();
      const { onCleanup } = makeCleanup();
      let autoHeight = false;

      const syncContentHeight = mountAngularCard(
        {
          ...makeCfg({ component: 'mfp-test-sizing-card' }),
          autoHeight: () => autoHeight,
        },
        vcr,
        onCleanup,
      );

      autoHeight = true;
      syncContentHeight?.();
      expect(setInput).toHaveBeenLastCalledWith('contentHeight', undefined);

      autoHeight = false;
      syncContentHeight?.();
      expect(setInput).toHaveBeenLastCalledWith('contentHeight', 260);
      expect(
        vcr.createComponent as ReturnType<typeof vi.fn>,
      ).toHaveBeenCalledTimes(1);
    });

    it('leaves a card that does not declare the input untouched', () => {
      const { vcr, setInput } = makeMockVcr();
      const { onCleanup } = makeCleanup();

      mountAngularCard(makeCfg(), vcr, onCleanup);

      expect(setInput).not.toHaveBeenCalledWith(
        'contentHeight',
        expect.anything(),
      );
    });

    it('stops observing the slot once the card is torn down', () => {
      const disconnect = vi.fn();
      const original = globalThis.ResizeObserver;
      const noop = (): void => undefined;
      globalThis.ResizeObserver = class {
        observe = noop;
        unobserve = noop;
        disconnect = disconnect;
      } as unknown as typeof ResizeObserver;
      addComponentToRegistry([TestSizingCard]);
      const { vcr } = makeMockVcr();
      const { onCleanup, runCleanup } = makeCleanup();

      mountAngularCard(
        makeCfg({ component: 'mfp-test-sizing-card' }),
        vcr,
        onCleanup,
      );
      runCleanup();

      globalThis.ResizeObserver = original;
      expect(disconnect).toHaveBeenCalled();
    });
  });
});
