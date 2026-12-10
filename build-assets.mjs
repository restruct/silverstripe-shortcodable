// Builds client/dist with Vite (replaces laravel-mix, 2026-12). Run it through package.json:
//   yarn build   minified, no source maps (what gets committed)
//   yarn dev     unminified, with inline source maps
//   yarn watch   as dev, rebuilding on change
//
// Why a script and not a vite.config file: a classic (non-module) script must be built as an IIFE,
// and Rolldown builds an IIFE from ONE entry only ("multiple inputs are not supported when
// output.codeSplitting is false"). So every classic script is its own build, and the styles are
// another. Vite's JS API runs them one after another from one shared config; `vite build` on the
// command line can only run one. (Same layout as restruct/silverstripe-admintweaks and -cookiebar.)
//
// Output names and paths are the ones laravel-mix produced, because the YAML and PHP load them by
// plain path (_config/config.yml extra_requirements_javascript/_css, _config.php enablePlugins()
// for the TinyMCE plugin) and composer extra.expose publishes client/dist.
// So: no hashes, explicit file names, no manifest, and client/dist is never emptied.
import { build } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const dev = watch || args.includes('--dev');

// Admin globals an import may resolve to, instead of being bundled. Same list as the webpack
// externals in the old webpack.mix.js (names as in @silverstripe/webpack-config js/externals.js).
// The scripts import none of them today (they use the globals jQuery, tinymce and simpler
// directly), so this only keeps a future `import $ from 'jquery'` from bundling a second jQuery
// into the admin.
const globals = {
    'i18n': 'i18n',
    'jquery': 'jQuery',
    'lib/TinyMCEActionRegistrar': 'TinyMCEActionRegistrar',
    'react': 'React',
    'react-dom': 'ReactDom',
    'lib/Injector': 'Injector',
};

// One entry per output file; the key is the output file name (without extension)
const parts = [
    {
        // Styles: one CSS file per .scss entry (Vite drops the empty JS chunks of CSS-only entries)
        input: {
            // Admin styles (dialog, editor button), _config/config.yml extra_requirements_css
            'shortcodable': 'client/src/styles/shortcodable.scss',
        },
    },
    {
        // The shortcodable object (dialog, placeholder conversion), loaded with
        // extra_requirements_javascript: a classic <script>, so an IIFE as the webpack bundle was
        input: { 'shortcodable': 'client/src/js/shortcodable.js' },
        format: 'iife',
    },
    {
        // The TinyMCE plugin: loaded by TinyMCE itself (enablePlugins() in _config.php) and by
        // extra_requirements_javascript, both as a classic script
        input: { 'editor_plugin': 'client/src/js/editor_plugin.js' },
        format: 'iife',
    },
    // (carried over from webpack.mix.js, where it was already disabled; client/dist/js/TinyMCE_shortcodable.js
    // is an older committed build that nothing loads, and its source is client/src/js/_deact_TinyMCE_shortcodable.js)
    // {
    //     input: { 'TinyMCE_shortcodable': 'client/src/js/TinyMCE_shortcodable.js' },
    //     format: 'iife',
    // },
];

const config = (part) => ({
    // Everything is configured here; do not pick up a vite.config file
    configFile: false,
    root,
    mode: dev ? 'development' : 'production',
    // Relative URLs in the CSS, as mix's setResourceRoot('../') gave (the styles only hold
    // data: URIs today)
    base: './',
    // No public/ dir: nothing besides the build output is copied into client/dist
    publicDir: false,
    css: {
        preprocessorOptions: {
            scss: {
                // Only what fires is listed; removed in Dart Sass 3, the CSS is unaffected today.
                // `global-builtin`: shortcodable.scss calls str-index()/str-slice()/str-length()
                // instead of the sass:string module's string.index() etc.
                silenceDeprecations: ['global-builtin'],
                quietDeps: true,
            },
        },
    },
    build: {
        outDir: 'client/dist',
        // client/dist holds every part's output, plus committed files no build writes
        // (client/dist/images, client/dist/js/TinyMCE_shortcodable.js); a part must never wipe another's files
        emptyOutDir: false,
        // `build` is minified without source maps (as `mix --production` was); `dev` is not
        // minified and inlines its source maps, so no stray .map files land in client/dist
        minify: !dev,
        cssMinify: !dev,
        sourcemap: dev ? 'inline' : false,
        // Keep one CSS file per entry, never inlined into JS
        cssCodeSplit: true,
        // Never inline a referenced file as a data: URI (mix did not either)
        assetsInlineLimit: 0,
        // Browser floor for the JS and (through cssTarget, which follows target) the CSS minifier.
        // Vite 8's default (chrome111/safari16.4) would rewrite media queries to range syntax,
        // `(width>=576px)`, which Safari before 16.4 ignores. This list is Vite 6's default ("modules").
        target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
        watch: watch ? {} : null,
        rolldownOptions: {
            input: part.input,
            // Imports of admin globals stay external and are read from window (see globals above)
            external: Object.keys(globals),
            output: {
                format: part.format ?? 'es',
                globals,
                entryFileNames: 'js/[name].js',
                // mix wrote the CSS to styles/, the module's own dir name (not css/)
                assetFileNames: 'styles/[name][extname]',
                // Vite drops licence comments when it minifies; keep them where a source has one
                comments: { legal: true },
            },
        },
    },
});

for (const part of parts) {
    await build(config(part));
}
