import { defineConfig, loadEnv, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const productionCspPlugin = (connectOrigins: string[]): Plugin => ({
  name: 'sankalp-production-csp',
  apply: 'build',
  transformIndexHtml(html) {
    const connectList = Array.from(
      new Set([
        "'self'",
        'https://www.google-analytics.com',
        'https://region1.google-analytics.com',
        ...connectOrigins,
      ])
    ).join(' ');
    const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://www.google-analytics.com; connect-src ${connectList}; object-src 'none'; base-uri 'self';" />`;
    return html.replace('<head>', `<head>\n    ${cspMeta}`);
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const connectOrigins: string[] = [];
  if (env.VITE_ADMIN_TELEMETRY_ENDPOINT) {
    try {
      const parsed = new URL(env.VITE_ADMIN_TELEMETRY_ENDPOINT);
      if (parsed.protocol === 'https:') connectOrigins.push(parsed.origin);
    } catch {
      // Ignore malformed env URL
    }
  }
  return {
    plugins: [react(), tailwindcss(), productionCspPlugin(connectOrigins)],
    server: {
      watch: {
        ignored: ['**/versions/**'],
      },
    },
  };
});
