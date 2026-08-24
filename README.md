# Little Wishes

A small gift registry for a family. Guests can claim gifts without an account. Parents can use a shared password to manage gifts and claims.

The application uses:

- Next.js App Router
- Vercel Functions
- One private Vercel Blob document
- A signed admin session cookie

It does not need a database or an external account service.

This can run for free on the Vercel Hobby plan.

## Main behavior

- The public page shows wanted, claimed, and remaining quantities.
- A guest can claim one or more available units.
- A client request ID prevents duplicate claims after a retry.
- Claimant names are optional. They are not sent to the public browser.
- Parents can add, edit, and delete gifts.
- A product URL supplies an image automatically when metadata is available. A manual image URL overrides it.
- Requests from Germany receive a German interface. Other countries receive English. The language button saves a manual choice.
- Parents can inspect and remove individual claims.
- Concurrent changes use Blob ETags. One write cannot silently replace another write.

## Registry photo

Add a portrait at `public/little-one.jpg` to replace the homepage placeholder. A vertical 4:5 crop works best.

## Local setup

1. Install the packages.

   ```bash
   npm install
   ```

2. Create a Vercel project.

3. Create a **private development** Blob store. In the store **Projects** page, connect it to this Vercel project for the Development environment only. Keep the default `BLOB` variable prefix. Do not use the Production store for local development.

4. Link the local directory to Vercel. Pull its Blob settings.

   ```bash
   npx vercel@latest link
   npx vercel@latest env pull .env.local --environment=development
   ```

   For an OIDC Blob connection, `.env.local` must now contain both `BLOB_STORE_ID` and `VERCEL_OIDC_TOKEN`. If `BLOB_STORE_ID` is absent, connect the store to the project and pull the file again.

5. If the pull did not create `.env.local`, copy the example file.

   ```bash
   cp .env.example .env.local
   ```

6. Add these local values to `.env.local`:

   ```dotenv
   ADMIN_PASSWORD=<output from the first command below>
   SESSION_SECRET=<output from the second command below>
   ```

   Create the two values with:

   ```bash
   openssl rand -hex 24
   openssl rand -hex 32
   ```

7. Start the application.

   ```bash
   npm run dev
   ```

   The local OIDC token expires after 12 hours. Run `npx vercel@latest env pull .env.local --environment=development` again when it expires, then restore your local admin values if the pull replaced them.

## Deploy to Vercel

1. Import the repository into Vercel.
2. Connect a private Blob store to the Production environment. This connection supplies `BLOB_STORE_ID`.
3. Add `ADMIN_PASSWORD` and `SESSION_SECRET` to the Production environment.
4. Redeploy the project. Vercel supplies and rotates `VERCEL_OIDC_TOKEN`; do not add it manually.
5. Open `/admin/login` and add the first gifts.

Use a different private Blob store for Preview and Development. Do not connect local development or a preview deployment to the Production gift data.

## Rate limit

Create one Vercel WAF rate-limit rule before you share the site:

- Condition: request method is `POST`
- Key: IP address
- Example limit: 20 requests per minute
- Action: return HTTP 429

This rule protects login and all mutation forms. The application also validates every input on the server and includes a claim-form honeypot.

## Checks

Run all automated checks:

```bash
npm test
npm run typecheck
npm run build
```

The test suite covers concurrent initialization, concurrent claims, ETag conflicts, invalid saved data, item rules, private public-data projection, cookie settings, and modified or expired sessions.

## Privacy notes

- The site asks search engines not to index any route.
- Vercel supplies an IP-derived country code with each request. The application uses it only to select English or German and does not store it.
- The `wishy-locale` cookie stores only the selected language (`en` or `de`) for one year.
- Do not put the child’s full name, birth date, address, or other private details on the page.
- External product images are loaded by the guest’s browser. Omit the image URL if you do not want this request.
- Rotate `SESSION_SECRET` to invalidate all existing admin sessions.
