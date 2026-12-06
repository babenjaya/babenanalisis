# BABEN 2.2 — No Demo + Cloudflare API Starter

BABEN is a static web application for video-metric analysis, product-feed analysis, profit estimation, and local URL-risk heuristics. This package removes simulated product records and adds a Cloudflare Worker API starter so the GitHub Pages frontend can call a separate HTTPS backend.

## Important: what is and is not live

- No sample/demo product data is displayed. If the feed is missing or fails, Product Intelligence shows an unavailable state.
- Video URL lookup is only automatic after a permitted provider/API is configured. Otherwise the user can enter metrics manually.
- The Worker is a secure proxy/adapter shell; it does **not** create marketplace API permissions or discover all marketplace products by itself.
- A truly broad “all viral products” feed requires a data provider with that coverage and explicit rights, or marketplace API scopes that actually expose the required discovery metrics. Seller APIs commonly expose the authorized shop, not every seller in a marketplace.
- BABEN's score is a heuristic based on fields supplied by the source. It is not an official TikTok/Shopee score and cannot guarantee sales.

## Architecture

`GitHub Pages (frontend) -> Cloudflare Worker (API) -> authorized marketplace/provider feed`

Cloudflare Workers Free currently documents 100,000 requests/day, subject to CPU, subrequest and other plan limits. Check the current limits before production use: https://developers.cloudflare.com/workers/platform/limits/ .

## Part A — Publish the API Worker (phone-friendly route)

1. Create/sign in to a Cloudflare account: https://dash.cloudflare.com/ .
2. Open **Workers & Pages** and create a Worker (HTTP Worker).
3. Name it `baben-api`.
4. Open the Worker editor and replace the starter code with all contents of `worker.js` from this package. Deploy it.
5. Open the Worker URL. It should look like `https://baben-api.<your-account>.workers.dev`.
6. Open the Worker **Settings > Variables and Secrets**. Add the variables below. Use **Secret** for tokens, never plain text in GitHub.

Variables (add only when a provider has supplied the endpoint/credential):

- `BABEN_PRODUCT_FEED_URL` — HTTPS JSON endpoint returning `{ "products": [...] }`.
- `BABEN_PRODUCT_FEED_TOKEN` — optional bearer token for that feed.
- `BABEN_VIDEO_LOOKUP_URL` — HTTPS endpoint accepting `GET ?url=<video-url>` and returning `views`, `likes`, `comments`, `shares`.
- `BABEN_VIDEO_LOOKUP_TOKEN` — optional bearer token.

7. Save/redeploy after adding variables.
8. Test `https://YOUR-WORKER.workers.dev/api/health`. It should return JSON with `ok: true` and booleans showing which feeds are configured. With no feed, `/api/products` correctly returns 503 and an empty product list; this is intentional, not a failure of demo mode.

Alternative CLI deployment (computer/Termux with Node/npm):

```bash
npm install -g wrangler
npx wrangler login
npx wrangler deploy
npx wrangler secret put BABEN_PRODUCT_FEED_URL
npx wrangler secret put BABEN_PRODUCT_FEED_TOKEN
npx wrangler secret put BABEN_VIDEO_LOOKUP_URL
npx wrangler secret put BABEN_VIDEO_LOOKUP_TOKEN
```

Skip secrets for integrations not yet available. The `wrangler.toml` in this folder names the Worker `baben-api`.

## Part B — Point GitHub Pages to the Worker

1. Open `baben-config.js` in the GitHub repository.
2. Change the empty string to the Worker URL, with no trailing slash. Example:

```js
window.BABEN_API_BASE = "https://baben-api.YOUR-ACCOUNT.workers.dev";
```

3. Commit the change and wait for GitHub Pages to publish.
4. Open BABEN and visit Product Intelligence. If the Worker is healthy but no feed is configured, it will say the feed is unavailable and show no fabricated products.

## Part C — Data contract for a product provider

The provider feed should return JSON like this (values below are placeholders, not actual marketplace data):

```json
{
  "updatedAt": "2026-12-06T10:00:00Z",
  "source": "Authorized provider name",
  "products": [
    {
      "id": "item-123",
      "title": "Product title",
      "platform": "Shopee",
      "category": "Home",
      "price": 75000,
      "sold30d": 1200,
      "growth7d": 25,
      "reviewCount": 350,
      "rating": 4.8,
      "competition": 45,
      "url": "https://shop.example/item"
    }
  ]
}
```

Unknown metrics should be omitted or null; BABEN does not invent a missing competition metric. `sold30d`, `growth7d`, and `competition` must have clearly documented definitions from the data provider.

## Part D — Video provider contract

The configured `BABEN_VIDEO_LOOKUP_URL` receives a query parameter `url`. It must return JSON such as:

```json
{
  "source": "Authorized provider",
  "video": {
    "title": "Video title",
    "platform": "TikTok",
    "views": 12000,
    "likes": 900,
    "comments": 80,
    "shares": 40,
    "duration": 30,
    "retention": 42
  }
}
```

Only use providers/platform APIs that are permitted to access the requested video and metrics. Public video links do not guarantee access to private analytics such as retention.

## Marketplace access reality

### TikTok Shop

Start at https://partner.tiktokshop.com/ and review the developer onboarding and API scope process. TikTok's Affiliate APIs require the appropriate app type/scopes and may require approval and seller/creator authorization. API access is not equivalent to unrestricted access to every product in the marketplace. See the official Affiliate API guide: https://partner.tiktokshop.com/docv2/page/affiliate-integration .

### Shopee

Start at https://open.shopee.com/ and review its official developer guide and API reference. Create an app, obtain the applicable permissions, and authorize the shop(s) whose data the app is allowed to access. This does not automatically grant a global trending-products feed across all Shopee sellers.

Do not scrape private endpoints, bypass login/CAPTCHA, or put partner keys/access tokens in frontend code.

## Security and operating notes

- `worker.js` allows CORS only from `https://babenjaya.github.io`. If the frontend domain changes, update `ALLOWED_ORIGIN` and redeploy.
- Tokens belong in Cloudflare Worker secrets, never in `baben-config.js`, HTML, or GitHub.
- Do not publish customer/shop access tokens or API credentials in screenshots.
- The Worker is a starter adapter. A real marketplace integration still needs a provider-specific adapter for OAuth, request signing, token refresh, pagination, rate limits, and field mapping.
- Free-tier limits can change. Monitor usage and provider rate limits.

## Main files

- `index.html`, `style.css`, `app.js` — frontend.
- `baben-config.js` — public Worker base URL (not a secret).
- `worker.js`, `wrangler.toml` — Cloudflare API Worker.
- `server.js` — optional local Node server for development.
- `.env.example` — local environment variable names.
