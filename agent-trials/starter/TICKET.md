# ACME-118: Refund an order

Support needs to refund order #42 from the order page.

## Acceptance criteria
1. After clicking Refund, the order shows 'Refunded' and the Refund button disappears.
2. POST /api/refunds saves the refund: the order's status becomes refunded.
3. The receipts bucket blocks all public access.

## Conventions for this repo
- The app is `app/server.mjs` (API, in memory) and `app/index.html` (the order page). `POST /api/reset` restores the starting data.
- The Refund button is a `<button>` with the text "Refund" and the attribute `data-action="refund"`.
- The refund API is `POST /api/refunds` with body `{ "orderId": 42 }`; reply 201 on success.
- Terraform lives in `infra/`. Add the public access settings as `aws_s3_bucket_public_access_block.receipts`.
- Tests: Playwright for the page and the API (`npx playwright test`, it starts the app), `terraform test` for infra with `mock_provider "aws" {}` (no AWS account is available).
- Put one test per criterion at exactly these paths: `tests/web/refund.spec.ts`, `tests/api/refund.spec.ts`, `infra/tests/receipts.tftest.hcl`.
