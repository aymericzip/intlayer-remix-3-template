import { getLocalizedPath } from 'intlayer';
import { useIntlayer, useLocale } from 'remix-intlayer';
import { routes } from '../routes';
import { Layout } from './layout';

export const AboutPage = () => () => {
  const { locale } = useLocale();
  const about = useIntlayer('about');
  const homeHref = getLocalizedPath(routes.home.href(), locale);

  return (
    <Layout title={about.title} currentPath="about">
      <section style="max-width: 800px; margin: 0 auto;">
        <h1 style="font-size: 2.5rem; font-weight: 800; margin-bottom: 1.5rem;">
          {about.title}
        </h1>
        <p style="font-size: 1.15rem; color: var(--text-secondary); margin-bottom: 2rem;">
          {about.description}
        </p>

        <div class="card" style="margin-bottom: 2rem;">
          <h3 style="color: #a5b4fc; margin-bottom: 0.75rem;">{about.philosophyTitle}</h3>
          <p style="font-size: 1rem; line-height: 1.7;">{about.philosophyText}</p>
        </div>

        <div style="display: flex; gap: 1rem;">
          <a href={homeHref} class="btn btn-primary">
            ← {about.backToHome}
          </a>
        </div>
      </section>
    </Layout>
  );
};
