import { getLocaleName, getLocalizedPath } from 'intlayer';
import { useIntlayer, useLocale } from 'remix-intlayer';
import type { Handle, RemixNode } from 'remix/ui';
import { routes } from '../routes';
import { Document } from './document';

type LayoutProps = {
  title: string;
  currentPath?: 'home' | 'about';
  children?: RemixNode;
};

/**
 * Page chrome: header with navigation and locale switcher, main content, footer.
 */
export const Layout = (handle: Handle<LayoutProps>) => () => {
  const { title, currentPath = 'home', children } = handle.props;
  const { locale, availableLocales } = useLocale();
  const common = useIntlayer('common');

  const homeHref = getLocalizedPath(routes.home.href(), locale);
  const aboutHref = getLocalizedPath(routes.about.href(), locale);
  const apiHref = getLocalizedPath(routes.apiGreeting.href(), locale);

  // The switcher keeps the visitor on the current page, in the target locale.
  const currentRoute = currentPath === 'about' ? routes.about : routes.home;

  return (
    <Document title={title}>
      <header>
        <div class="nav-container">
          <a href={homeHref} class="brand">
            <span>Remix 3</span>
            <span class="brand-badge">Intlayer</span>
          </a>
          <nav>
            <ul>
              <li>
                <a href={homeHref} class={currentPath === 'home' ? 'active' : ''}>
                  {common.nav.home}
                </a>
              </li>
              <li>
                <a href={aboutHref} class={currentPath === 'about' ? 'active' : ''}>
                  {common.nav.about}
                </a>
              </li>
              <li>
                <a href={apiHref} target="_blank">
                  {common.nav.api}
                </a>
              </li>
            </ul>
          </nav>
          <div class="controls">
            <div class="lang-switcher">
              {availableLocales.map((localeItem) => {
                const isActive = localeItem === locale;

                return (
                  <a
                    key={localeItem}
                    href={getLocalizedPath(currentRoute.href(), localeItem)}
                    class={`lang-btn ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    title={`${common.switchLanguage} ${getLocaleName(localeItem, locale)}`}
                  >
                    {localeItem.toUpperCase()}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer>
        <p>{common.footer}</p>
      </footer>
    </Document>
  );
};
