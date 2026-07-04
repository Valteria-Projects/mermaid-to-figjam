const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const isWatch = process.argv.includes('--watch');

// Build configuration for the main plugin code
const buildConfig = {
  entryPoints: ['src/code.ts'],
  bundle: true,
  outfile: 'dist/code.js',
  format: 'iife',
  target: 'es6',
  minify: !isWatch,
  sourcemap: isWatch ? 'inline' : false,
  define: {
    'process.env.NODE_ENV': isWatch ? '"development"' : '"production"',
  },
};

// Copy UI HTML file to dist
function copyUI() {
  const srcPath = path.join(__dirname, 'src', 'ui.html');
  const destPath = path.join(__dirname, 'dist', 'ui.html');

  // Ensure dist directory exists
  fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });

  // Copy the file
  fs.copyFileSync(srcPath, destPath);
  console.log('Copied ui.html to dist/');
}

async function build() {
  try {
    if (isWatch) {
      // Watch mode
      const ctx = await esbuild.context(buildConfig);
      await ctx.watch();
      console.log('Watching for changes...');

      // Initial UI copy
      copyUI();

      // Watch UI file for changes
      fs.watch(path.join(__dirname, 'src', 'ui.html'), (eventType) => {
        if (eventType === 'change') {
          copyUI();
        }
      });
    } else {
      // Production build
      await esbuild.build(buildConfig);
      copyUI();
      console.log('Build complete!');
    }
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

build();
