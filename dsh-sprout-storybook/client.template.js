window.__ModuleLoader__.load({
  id: 'dsh-sprout-storybook',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'sprout-storybook'
    const APP_HTML = __APP_HTML__
    const DICT = {
      zh: {
        'nav.label': '小芽绘本',
        'panel.title': '小芽绘本工坊',
      },
      en: {
        'nav.label': 'Sprout books',
        'panel.title': 'Sprout Storybook Studio',
      },
    }

    const CSS = `
      .sprout-panel {
        width: 100%;
        height: 100%;
        min-height: 0;
        overflow: hidden;
        background: #f5efe2;
      }
      .sprout-frame {
        display: block;
        width: 100%;
        height: 100%;
        border: 0;
        background: #f5efe2;
      }
    `

    function SproutIcon({ size = 18 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 64 64',
          fill: 'none',
          'aria-hidden': true,
          style: { display: 'block' },
        },
        h('path', {
          d: 'M13 14.5h22.5A7.5 7.5 0 0 1 43 22v29H20.5A7.5 7.5 0 0 1 13 43.5v-29Z',
          stroke: 'currentColor',
          strokeWidth: 4,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M21 23h14M21 31h14M21 39h9',
          stroke: 'currentColor',
          strokeWidth: 3.4,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M42.5 27c3.6-9.5 10.1-12.4 16.5-11.5-.7 8.6-6.4 14.2-16.5 14.2',
          fill: 'currentColor',
          opacity: 0.92,
        }),
        h('path', {
          d: 'M41.2 31.5c1.1-7.1 4.2-12.4 9.1-16',
          stroke: 'currentColor',
          strokeWidth: 3.2,
          strokeLinecap: 'round',
        }),
      )
    }

    function Panel({ t }) {
      return h(
        'div',
        { className: 'sprout-panel' },
        h('style', null, CSS),
        h('iframe', {
          className: 'sprout-frame',
          srcDoc: APP_HTML,
          title: t('panel.title'),
          sandbox:
            'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-pointer-lock',
          allow: 'fullscreen; clipboard-read; clipboard-write',
          allowFullScreen: true,
          referrerPolicy: 'no-referrer',
        }),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en }),
          'dsh-sprout-storybook: locale',
        )
        const t = ctx.locale.bind(NS)

        ctx.effect(
          () =>
            ctx.slots.inject('main', () =>
              ctx.slots.register({ name: 'main', key: 'sprout-storybook' }, () =>
                h(Panel, { t }),
              ),
            ),
          'dsh-sprout-storybook: main panel',
        )

        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.panellist', () =>
              ctx.slots.register(
                {
                  name: 'sidebar.panellist',
                  id: 'sprout-storybook',
                  order: 9,
                  label: () => t('nav.label'),
                },
                SproutIcon,
              ),
            ),
          'dsh-sprout-storybook: sidebar entry',
        )
      },
    }
  },
})
