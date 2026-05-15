# Graph Report - remix_-billmind-ai  (2026-05-15)

## Corpus Check
- 43 files · ~23,594 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 243 nodes · 366 edges · 29 communities (26 shown, 3 thin omitted)
- Extraction: 82% EXTRACTED · 18% INFERRED · 0% AMBIGUOUS · INFERRED: 67 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e76959ad`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 16|Community 16]]

## God Nodes (most connected - your core abstractions)
1. `authFetch()` - 30 edges
2. `ProductItemSchema` - 13 edges
3. `BillSchema` - 13 edges
4. `User` - 9 edges
5. `Product` - 8 edges
6. `BillProduct` - 8 edges
7. `ProductUpdate` - 8 edges
8. `Notification` - 7 edges
9. `Bill` - 7 edges
10. `process_bills_batch()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `add_keyword()` --calls--> `CategoryKeyword`  [INFERRED]
  backend/routers/categories.py → backend/models.py
- `handleRedeem()` --calls--> `authFetch()`  [INFERRED]
  frontend/views/SubscriptionExpiredView.tsx → frontend/services/apiService.ts
- `process_bills_batch()` --calls--> `get_scan_bill_prompt()`  [INFERRED]
  backend/routers/ai.py → backend/prompts.py
- `get_current_user()` --calls--> `TokenData`  [INFERRED]
  backend/auth.py → backend/schemas.py
- `create_coupon()` --calls--> `Coupon`  [INFERRED]
  backend/generate_coupons.py → backend/models.py

## Communities (29 total, 3 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (33): AuthProvider(), useAuth(), addCategoryKeyword(), authFetch(), batchScanBills(), changePassword(), chatWithAI(), createCategory() (+25 more)

### Community 1 - "Community 1"
Cohesion: 0.1
Nodes (37): AuthEmailRequest, BatchBillScanRequest, BillBase, BillCreate, BillListResponse, BillProductCreate, BillProductResponse, BillResponse (+29 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (30): Bill, BillProduct, CategoryKeyword, Coupon, Notification, Product, ProductCategory, User (+22 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (25): create_access_token(), get_current_user(), get_password_hash(), Verify a password against a hash., Create a JWT access token., Get the current authenticated user from JWT token., Require the caller to supply the X-Admin-Secret header that matches     the ADMI, verify_admin_secret() (+17 more)

### Community 4 - "Community 4"
Cohesion: 0.22
Nodes (6): NotificationPoller(), fetchDashboard(), handleDeleteBill(), handleImportBills(), useShareTarget(), ResetPasswordView()

### Community 5 - "Community 5"
Cohesion: 0.29
Nodes (6): create_coupon(), generate_code(), Generate a secure, random alphanumeric code like BILL-ABCDE12345, Create `count` coupon codes.      Args:         price:  Reference / display pric, admin_create_coupons(), Create one or more coupon codes.      Headers:         X-Admin-Secret: <ADMIN_SE

### Community 6 - "Community 6"
Cohesion: 0.38
Nodes (3): deleteBill(), getBills(), saveBill()

### Community 8 - "Community 8"
Cohesion: 0.33
Nodes (4): Config, get_settings(), Settings, BaseSettings

### Community 9 - "Community 9"
Cohesion: 0.29
Nodes (6): get_chat_prompt(), get_scan_bill_prompt(), chat(), Saves the image locally and triggers Gemini to extract JSON.     Returns the par, Chat with the financial assistant about your bills., scan_bill()

### Community 10 - "Community 10"
Cohesion: 0.33
Nodes (5): get_unread_notifications(), mark_notifications_read(), NotificationResponse, Fetch all unread notifications for the current authenticated user., Mark all unread notifications for the user as read.

### Community 12 - "Community 12"
Cohesion: 0.4
Nodes (4): Sends an HTML verification email to the user., Sends an HTML password reset email to the user., send_password_reset_email(), send_verification_email()

### Community 13 - "Community 13"
Cohesion: 0.4
Nodes (4): health_check(), Root endpoint - API health check., Health check endpoint., root()

### Community 16 - "Community 16"
Cohesion: 0.5
Nodes (3): Redeem a coupon code to add tokens and extend subscription., redeem_coupon(), RedeemRequest

## Knowledge Gaps
- **32 isolated node(s):** `Verify a password against a hash.`, `Create a JWT access token.`, `Get the current authenticated user from JWT token.`, `Require the caller to supply the X-Admin-Secret header that matches     the ADMI`, `Config` (+27 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `register()` connect `Community 3` to `Community 2`?**
  _High betweenness centrality (0.279) - this node is a cross-community bridge._
- **Why does `User` connect `Community 2` to `Community 16`, `Community 10`, `Community 3`?**
  _High betweenness centrality (0.275) - this node is a cross-community bridge._
- **Why does `handleSubmit()` connect `Community 3` to `Community 0`?**
  _High betweenness centrality (0.244) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `ProductItemSchema` (e.g. with `User` and `Bill`) actually correct?**
  _`ProductItemSchema` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 11 inferred relationships involving `BillSchema` (e.g. with `User` and `Bill`) actually correct?**
  _`BillSchema` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `User` (e.g. with `RedeemRequest` and `NotificationResponse`) actually correct?**
  _`User` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Verify a password against a hash.`, `Create a JWT access token.`, `Get the current authenticated user from JWT token.` to the rest of the system?**
  _32 weakly-connected nodes found - possible documentation gaps or missing edges._