/**
 * Cloudflare Worker of the site: the pages are static files, only the HTML
 * fragments of the demos (`/demos/*`, `/fr/demos/*`) are rendered here.
 */
import { localeMap } from 'intlayer';
import { intlayer, setVariant } from 'remix-intlayer';
import { asyncContext } from 'remix/middleware/async-context';
import { render } from 'remix/middleware/render';
import { createRouter } from 'remix/router';
import { HTMLFragment } from './components/ui/HTMLFragment';
import { CompatRows } from './features/compat/CompatRows';
import { parseSearchParams as parseCompatCount } from './features/compat/public/compatState';
import { DatabaseResults, readDatabase } from './features/database/DatabaseDemo';
import { ExperimentClicks } from './features/experiments/ExperimentsDemo';
import { FormattingRows } from './features/formatting/FormattingRows';
import { parseSearchParams as parseFormattingState } from './features/formatting/public/formattingState';
import { renderEditedHtml } from './features/html/HtmlDemo';
import { loadDynamicDescription } from './features/importModes/ImportModesDemo';
import { LiveContent } from './features/live/LiveDemo';
import { compileEditedMarkdown } from './features/markdown/MarkdownDemo';
import { ContentNodesResults } from './features/nodes/ContentNodesResults';
import { parseSearchParams as parseContentNodesState } from './features/nodes/public/contentNodesState';
import { TONES, ToneMessage } from './features/variants/VariantsDemo';
import { routes } from './routes';
import { renderFragment } from './utils/renderFragment';

const locales = localeMap(({ locale }) => locale);

const router = createRouter({ middleware: [asyncContext(), intlayer(), render()] });

const toCount = (value: string | null): number => {
  const count = Number(value);

  return Number.isInteger(count) && count > 0 ? count : 0;
};

router.map(routes.demos, {
  actions: {
    contentNodes: (context) =>
      renderFragment(context, <ContentNodesResults state={parseContentNodesState(context.url.searchParams)} />),
    formatting: (context) =>
      renderFragment(context, <FormattingRows state={parseFormattingState(context.url.searchParams)} />),
    markdownRenderer: (context) =>
      renderFragment(context, <HTMLFragment html={compileEditedMarkdown(context.url.searchParams.get('source') ?? '')} />),
    htmlRenderer: (context) =>
      renderFragment(context, <HTMLFragment html={renderEditedHtml(context.url.searchParams.get('source') ?? '')} />),
    async importModes(context) {
      const locale = locales.find((item) => item === context.url.searchParams.get('locale'));

      if (!locale) return new Response('Bad Request', { status: 400 });

      return renderFragment(
        context,
        <p class="mt-3 rounded-lg bg-background px-4 py-3 text-sm">{await loadDynamicDescription(locale)}</p>
      );
    },
    async database(context) {
      const reads = await readDatabase(context.url.searchParams, context.intlayer.locale);

      return renderFragment(context, <DatabaseResults reads={reads} />);
    },
    live: (context) =>
      renderFragment(
        context,
        <LiveContent
          revision={toCount(context.url.searchParams.get('revision'))}
          lastUpdateTime={context.url.searchParams.get('time') ?? ''}
        />
      ),
    compat: (context) =>
      renderFragment(context, <CompatRows count={parseCompatCount(context.url.searchParams)} />),
    toneMessage(context) {
      const tone = TONES.find((item) => item === context.url.searchParams.get('tone'));

      if (!tone) return new Response('Bad Request', { status: 400 });
      setVariant(tone);

      return renderFragment(context, <ToneMessage />);
    },
    experimentClicks: (context) =>
      renderFragment(context, <ExperimentClicks clicks={toCount(context.url.searchParams.get('clicks'))} />),
  },
});

type Environment = { ASSETS: { fetch: (request: Request) => Promise<Response> } };

export default {
  // Only `/demos/*` and `/<locale>/demos/*` reach the router
  fetch: (request: Request, { ASSETS }: Environment) =>
    /^\/(?:[\w-]+\/)?demos\//.test(new URL(request.url).pathname)
      ? router.fetch(request)
      : ASSETS.fetch(request),
};
