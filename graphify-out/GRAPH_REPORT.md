# Graph Report - .  (2026-06-23)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 333 nodes · 440 edges · 52 communities (28 shown, 24 thin omitted)
- Extraction: 83% EXTRACTED · 17% INFERRED · 0% AMBIGUOUS · INFERRED: 75 edges (avg confidence: 0.67)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `588f834d`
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
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]

## God Nodes (most connected - your core abstractions)
1. `authFetch()` - 30 edges
2. `App` - 18 edges
3. `ProductItemSchema` - 13 edges
4. `BillSchema` - 13 edges
5. `User` - 9 edges
6. `Product` - 8 edges
7. `BillProduct` - 8 edges
8. `ProductUpdate` - 8 edges
9. `Notification` - 7 edges
10. `Bill` - 7 edges

## Surprising Connections (you probably didn't know these)
- `batchScanBills` --semantically_similar_to--> `get_scan_bill_prompt`  [INFERRED] [semantically similar]
  frontend/services/apiService.ts → backend/prompts.py
- `chatWithAI` --semantically_similar_to--> `get_chat_prompt`  [INFERRED] [semantically similar]
  frontend/services/apiService.ts → backend/prompts.py
- `login` --conceptually_related_to--> `Authentication and Authorization (JWT)`  [INFERRED]
  backend/routers/auth.py → key_topics.md
- `add_keyword()` --calls--> `CategoryKeyword`  [INFERRED]
  backend/routers/categories.py → backend/models.py
- `handleRedeem()` --calls--> `authFetch()`  [INFERRED]
  frontend/views/SubscriptionExpiredView.tsx → frontend/services/apiService.ts

## Hyperedges (group relationships)
- **Share Target Flow** — service_worker_fetch, usesharetarget_usesharetarget, addbillmodal_addbillmodal [INFERRED 0.85]
- **Authentication Flow** — authcontext_authprovider, authcontext_useauth, loginview_loginview, verifyview_verifyview, resetpasswordview_resetpasswordview, settingsview_settingsview [INFERRED 0.85]
- **Authentication Flow** — auth_register, auth_login, auth_get_current_user, email_utils_send_verification_email [INFERRED 0.95]
- **Bill Processing Flow** — ai_scan_bill, ai_process_bills_batch, bills_create_bill, models_bill [INFERRED 0.85]
- **Logo Composition** — logo_image, logo_document, logo_lightning [INFERRED 0.95]

## Communities (52 total, 24 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (38): Bill, BillProduct, CategoryKeyword, Coupon, Notification, Product, ProductCategory, User (+30 more)

### Community 1 - "Community 1"
Cohesion: 0.09
Nodes (33): AuthProvider(), useAuth(), addCategoryKeyword(), authFetch(), batchScanBills(), changePassword(), chatWithAI(), createCategory() (+25 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (40): AddBillModal, batchScanBills, changePassword, chatWithAI, deleteBill, exportAllBills, forgotPassword, getBills (+32 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (37): AuthEmailRequest, BatchBillScanRequest, BillBase, BillCreate, BillListResponse, BillProductCreate, BillProductResponse, BillResponse (+29 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (25): create_access_token(), get_current_user(), get_password_hash(), Verify a password against a hash., Create a JWT access token., Get the current authenticated user from JWT token., Require the caller to supply the X-Admin-Secret header that matches     the ADMI, verify_admin_secret() (+17 more)

### Community 5 - "Community 5"
Cohesion: 0.22
Nodes (6): NotificationPoller(), fetchDashboard(), handleDeleteBill(), handleImportBills(), useShareTarget(), ResetPasswordView()

### Community 6 - "Community 6"
Cohesion: 0.18
Nodes (11): addCategoryKeyword, createCategory, deleteCategoryKeyword, getCategories, getProducts, updateCategory, updateProduct, CategoryManagerModal (+3 more)

### Community 7 - "Community 7"
Cohesion: 0.29
Nodes (6): create_coupon(), generate_code(), Generate a secure, random alphanumeric code like BILL-ABCDE12345, Create `count` coupon codes.      Args:         price:  Reference / display pric, admin_create_coupons(), Create one or more coupon codes.      Headers:         X-Admin-Secret: <ADMIN_SE

### Community 8 - "Community 8"
Cohesion: 0.29
Nodes (8): process_bills_batch, scan_bill, get_current_user, create_bill, get_db, Bill Model, User Model, BillCreate Schema

### Community 9 - "Community 9"
Cohesion: 0.38
Nodes (3): deleteBill(), getBills(), saveBill()

### Community 11 - "Community 11"
Cohesion: 0.29
Nodes (6): get_chat_prompt(), get_scan_bill_prompt(), chat(), Saves the image locally and triggers Gemini to extract JSON.     Returns the par, Chat with the financial assistant about your bills., scan_bill()

### Community 12 - "Community 12"
Cohesion: 0.33
Nodes (4): Config, get_settings(), Settings, BaseSettings

### Community 14 - "Community 14"
Cohesion: 0.4
Nodes (4): Sends an HTML verification email to the user., Sends an HTML password reset email to the user., send_password_reset_email(), send_verification_email()

### Community 15 - "Community 15"
Cohesion: 0.4
Nodes (4): health_check(), Root endpoint - API health check., Health check endpoint., root()

### Community 18 - "Community 18"
Cohesion: 0.5
Nodes (4): getAuthToken, removeAuthToken, setAuthToken, AuthProvider

### Community 21 - "Community 21"
Cohesion: 0.67
Nodes (3): Document/Receipt Concept, Billmind AI Logo Image, Lightning/Speed Concept

## Knowledge Gaps
- **93 isolated node(s):** `Verify a password against a hash.`, `Create a JWT access token.`, `Get the current authenticated user from JWT token.`, `Require the caller to supply the X-Admin-Secret header that matches     the ADMI`, `Config` (+88 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `register()` connect `Community 4` to `Community 0`?**
  _High betweenness centrality (0.148) - this node is a cross-community bridge._
- **Why does `User` connect `Community 0` to `Community 4`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **Why does `handleSubmit()` connect `Community 4` to `Community 1`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `ProductItemSchema` (e.g. with `User` and `Bill`) actually correct?**
  _`ProductItemSchema` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 11 inferred relationships involving `BillSchema` (e.g. with `User` and `Bill`) actually correct?**
  _`BillSchema` has 11 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Verify a password against a hash.`, `Create a JWT access token.`, `Get the current authenticated user from JWT token.` to the rest of the system?**
  _93 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._