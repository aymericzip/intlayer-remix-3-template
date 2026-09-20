import { intlayer, useIntlayer, useLocale } from 'remix-intlayer';
import { render } from 'remix/middleware/render';
import { createRouter } from 'remix/router';
import { routes } from './routes';
import { AboutPage } from './views/about';
import { HomePage } from './views/home';

/**
 * Remix 3 router with the Intlayer and render middlewares.
 *
 * `intlayer()` handles the locale routing (`/about` → `/fr/about` redirect for
 * a French visitor, `/fr/about` served from the `about` route, `/en/about` →
 * `/about`) and exposes the resolved locale to the hooks used in the views.
 *
 * `render()` installs `context.render(node, init)`, which streams a Remix UI
 * JSX tree into an HTML response.
 */
export const router = createRouter({
  middleware: [intlayer(), render()],
});

/**
 * Map defined routes to their corresponding actions. `/`, `/fr`, `/es`… all
 * reach `home`; the locale comes from the request context.
 */
router.map(routes, {
  actions: {
    home(context) {
      return context.render(<HomePage />);
    },
    about(context) {
      return context.render(<AboutPage />);
    },
    apiGreeting() {
      const { locale } = useLocale();
      const home = useIntlayer('home');

      return Response.json({
        success: true,
        locale,
        message: home.title,
        timestamp: new Date().toISOString(),
      });
    },
  },
});
