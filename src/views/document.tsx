import { getHTMLTextDir } from 'intlayer';
import { useIntlayer, useLocale } from 'remix-intlayer';
import type { Handle, RemixNode } from 'remix/ui';
import { styles } from './styles';

type DocumentProps = {
  title: string;
  children?: RemixNode;
};

/**
 * HTML shell shared by every page.
 *
 * A Remix UI component is a setup function returning a render function. The
 * `<html lang dir>` attributes come from the locale resolved by the
 * `intlayer()` middleware, read through `useLocale()` with no argument.
 */
export const Document = (handle: Handle<DocumentProps>) => () => {
  const { title, children } = handle.props;
  const { locale } = useLocale();
  const common = useIntlayer('common');

  return (
    <html lang={locale} dir={getHTMLTextDir(locale)}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>
          {title} | {common.appName}
        </title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <style innerHTML={styles} />
      </head>
      <body>{children}</body>
    </html>
  );
};
