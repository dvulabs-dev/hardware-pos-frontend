# DVULabs Hardware Shop POS Demo (`hardware-pos-demo`)

A customer-facing, tablet-ready Hardware Shop Point of Sale (POS) demo built for **DVULabs** using **React, TypeScript, Vite, and Tailwind CSS**.

A Sri Lankan hardware shop owner can open the live demo link on a tablet and test selling, barcode scanning, box vs. piece quantities, decimal cable lengths, serial-tracked warranties, barcode label printing, and receipt customisation without training.

---

## Important Note on Demo Architecture & Access Control

- **Browser-local demo data:** All sample products, stock movements, completed sales, warranties, demo users, and receipt settings are stored in `localStorage` (`dvulabs_hardware_pos_demo_v2`). Each browser has its own independent demo sandbox.
- **Role switcher is for demonstration only:** The **Demo role** switcher in the sidebar (`Cashier`, `Stock Clerk`, `Owner`) lets a prospective customer preview staff views in one tap. **In production, authentication, user sessions, and role-based access control (RBAC) belong on the backend server**—never in client-side state alone.
- The shop is set up as `Sri Construction`. Customer names (`Nimal Perera`), phone numbers, and serial numbers in the seed dataset are fictional.

---

## Seeded Demo Data

- **M8 bolt** (`HW-BOLT-M8`) — `LKR 35 / piece`, opening stock `240 pieces`. Separate piece barcode (`4791001000011`) and box barcode (`4791001000018`, 1 box = 100 pieces).
- **Electrical cable** (`HW-CABLE-25`) — `LKR 160 / metre`, opening stock `100 metres`. Supports decimal quantities (e.g., `2.5 metres`).
- **Cordless drill** (`HW-DRILL-18V`) — `LKR 18,000 / each`, opening stock `3`. Requires 1 serial number per drill at checkout and creates a 12-month demo warranty.
- **PVC elbow** (`HW-PVC-ELBOW`) — `LKR 90 / each`, opening stock `50`.
- **Pre-seeded drill sale & warranty:** Invoice `INV-0001` with serial `DRL-2026-0841` for immediate warranty lookup testing.

---

## Features

- **Home:** large shortcuts, today's sales and cash, low-stock list, latest bills.
- **Billing:** categories, search, barcode scanning, discounts, cash / card / bank / credit payment, held bills, quotations.
- **Bills & returns:** reprint, partial returns with restocking and refunds.
- **Products & stock:** about 40 sample items, photos or illustrations, receive, stock count, labels, history, CSV export.
- **Suppliers:** reorder list per supplier.
- **Customers:** credit limits, balances, payments, history.
- **Reports:** sales, profit, expenses, best sellers, stock value.

Card and bank payments are only recorded; no payment terminal or bank is connected. Demo data now uses the `dvulabs_hardware_pos_demo_v2` storage key, so data from the earlier 4-product demo is not carried over (it remains under the `_v1` key).

Illustration rules: [docs/illustration-style.md](docs/illustration-style.md).

---

## Local Run Instructions

### Prerequisites
- Node.js 18+ (tested with Node 24)

### Commands
```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Tests & Production Build
```bash
npm test
npm run build
npm run preview
```

---

## Vercel Static Deployment

This project builds to a static `dist/` bundle (`vercel.json` is included).

### Option A: Deploy via Vercel Dashboard
1. Push this repository to GitHub/GitLab/Bitbucket.
2. In Vercel, click **Add New Project** and import the repository.
3. Framework Preset: **Vite** (Build Command: `npm run build`, Output Directory: `dist`).
4. Click **Deploy**.

### Option B: Deploy via Vercel CLI
```bash
npm install -g vercel
vercel --prod
```

---

## Short Customer Demo Guide (5-Minute Walkthrough)

1. **Cashier Sale & Change Calculation (Sell tab)**
   - The app opens directly on **Sell** as **Cashier**.
   - Tap **M8 bolt** (or use **Scan barcode → Try sample barcode**) to add `10 pieces`, and **Electrical cable** set to `2.5 metres`.
   - Confirm total is **LKR 750**. Enter Cash Received **1000** → Change shows **LKR 250**.
   - Tap **Confirm Cash Payment** to generate **INV-0002**, then preview **Print receipt** (80mm) or **Print A4 invoice**.
2. **Try Barcode Scanning Without Printed Labels**
   - Tap **Scan barcode** on **Sell**.
   - If camera permission is denied or unavailable, manual barcode entry stays active.
   - Use **Try sample barcode** to compare scanning an **M8 bolt (1 piece)** vs **M8 bolt — Box (100 pieces)**.
3. **Reprint Safety**
   - Open **Sales**, select an invoice, and reprint. Refresh the browser and confirm bolt stock remains `230 pieces` and cable remains `97.5 metres`.
4. **Serial-Tracked Drill & Warranty Lookup**
   - Sell 1 **Cordless drill**, enter a serial number at checkout, and verify it appears under **Warranties**.
   - Search `DRL-2026-0841` or `INV-0001` on **Warranties** and tap **Record sample claim**.
5. **Receive Box Stock & Print Code 128 Labels**
   - Switch **Demo Role** to **Stock Clerk** (or **Owner**) and open **Inventory**.
   - Tap **Receive stock** on **M8 bolt**, choose `1 box`, verify the preview shows **`240 → 340 pieces`**, and confirm.
   - As **Owner**, click **Add product**, click **Generate Code 128**, preview and print labels, then scan or type that generated barcode on **Sell**.
6. **Customise Receipt & Reset**
   - As **Owner**, open **Settings** to edit shop name, logo, contact number, and receipt footer with the live preview.
   - Tap **Reset demo data** (confirmed modal) anytime to restore the original starting state.

---

## Hardware & Print Verification Still Pending

The following physical device tests require on-site customer hardware and remain pending outside browser simulation:
- Physical **USB / Bluetooth HID keyboard-wedge barcode scanner** test (verifying carriage-return suffix and scan speed on the target tablet/POS terminal).
- Physical **80mm thermal receipt printer** test (verifying paper width, margin trim, and driver scaling via browser print or ESC/POS bridge).
- Physical **A4 office printer** layout verification on paper.
- Physical **adhesive barcode label printer** test (verifying Code 128 bar density and scanability at the target label stock size).
