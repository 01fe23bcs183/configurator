# Deployment Guide

This document provides step-by-step instructions for deploying the 3D Building Configurator.

## Current Deployment

The application is currently deployed at:
- **URL**: https://peb-configurator-app-rewsq7xm.devinapps.com
- **Platform**: Devin Apps (static hosting)

## Prerequisites

- Node.js 18 or higher
- npm or yarn
- Git

## Build Process

### 1. Install Dependencies

```bash
npm install
```

### 2. Build for Production

```bash
npm run build
```

This creates a `dist/` directory containing:
- `index.html` - Entry HTML file
- `assets/index-*.js` - Bundled JavaScript (~1.3MB, ~308KB gzipped)
- `assets/index-*.css` - Bundled CSS

### 3. Preview Build Locally

```bash
npm run preview
```

This starts a local server at `http://localhost:4173` to preview the production build.

## Deployment Options

### Option 1: Static Hosting (Recommended)

The app is a static single-page application (SPA) that can be hosted on any static hosting service.

#### Netlify

1. Connect your GitHub repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `dist`
4. Deploy

#### Vercel

1. Import your GitHub repository to Vercel
2. Framework preset: Vite
3. Build command: `npm run build`
4. Output directory: `dist`
5. Deploy

#### GitHub Pages

1. Install gh-pages: `npm install -D gh-pages`
2. Add to package.json scripts:
   ```json
   "deploy": "npm run build && gh-pages -d dist"
   ```
3. Run: `npm run deploy`

#### AWS S3 + CloudFront

1. Create S3 bucket with static website hosting
2. Upload `dist/` contents to bucket
3. Create CloudFront distribution pointing to S3
4. Configure custom domain (optional)

### Option 2: Docker

Create a `Dockerfile`:

```dockerfile
# Build stage
FROM node:18-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Create `nginx.conf`:

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Build and run:

```bash
docker build -t building-configurator .
docker run -p 80:80 building-configurator
```

### Option 3: Node.js Server

For environments requiring a Node.js server:

```javascript
// server.js
const express = require('express');
const path = require('path');
const app = express();

app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

## Environment Variables

The application currently doesn't require environment variables. If you need to add configuration:

1. Create `.env` file:
   ```
   VITE_API_URL=https://api.example.com
   ```

2. Access in code:
   ```typescript
   const apiUrl = import.meta.env.VITE_API_URL
   ```

Note: Only variables prefixed with `VITE_` are exposed to the client.

## Performance Optimization

### Bundle Size

Current bundle size:
- JavaScript: ~1.3MB (uncompressed), ~308KB (gzipped)
- CSS: ~50KB (uncompressed), ~10KB (gzipped)

To reduce bundle size:

1. **Code Splitting** (future enhancement):
   ```typescript
   const ConfigPanel = lazy(() => import('./ConfigPanel'))
   ```

2. **Tree Shaking**: Already enabled by Vite

3. **Compression**: Enable gzip/brotli on your server

### Caching

Configure your server/CDN to cache static assets:

```
# Recommended cache headers
/assets/*  Cache-Control: public, max-age=31536000, immutable
/index.html  Cache-Control: no-cache
```

## Monitoring

### Error Tracking

Consider adding error tracking (e.g., Sentry):

```bash
npm install @sentry/react
```

```typescript
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "YOUR_SENTRY_DSN",
  environment: import.meta.env.MODE,
});
```

### Analytics

Add analytics (e.g., Google Analytics, Plausible):

```html
<!-- In index.html -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_ID"></script>
```

## Troubleshooting Deployment

### White Screen After Deploy

1. Check browser console for errors
2. Verify all assets are loading (check Network tab)
3. Ensure base URL is correct in `vite.config.ts`:
   ```typescript
   export default defineConfig({
     base: '/', // or '/subdirectory/' if not at root
   })
   ```

### WebGL Not Supported

The app requires WebGL. Add a fallback message:

```html
<noscript>
  <p>This application requires WebGL support.</p>
</noscript>
```

### CORS Issues

If loading external resources, configure CORS headers on your server.

### Large Bundle Warning

Vite warns about chunks > 500KB. This is expected for Three.js applications. To suppress:

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 1500,
  },
})
```

## Continuous Deployment

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build
        run: npm run build
      
      - name: Deploy to Netlify
        uses: netlify/actions/cli@master
        with:
          args: deploy --prod --dir=dist
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

## Rollback

If a deployment causes issues:

1. **Netlify/Vercel**: Use the dashboard to rollback to a previous deploy
2. **Manual**: Re-deploy a previous Git commit
3. **Docker**: Tag images and rollback to previous tag

```bash
# Rollback to previous commit
git checkout <previous-commit>
npm run build
# Deploy dist/
```
