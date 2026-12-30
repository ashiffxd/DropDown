# DropVault — Temporary File-Sharing Web Application

A clean, production-ready temporary file-sharing web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Vercel Blob Storage**.

Workflow: **Authenticate → Upload → Generate Share Link → Share → Delete**

---

## Features

- **Passcode-protected access** verified server-side with constant-time comparison (`crypto.timingSafeEqual`).
- **Secure session handling** using an `HttpOnly`, `SameSite=Strict`, HMAC-SHA256 signed session cookie bound to `ADMIN_PASSCODE`. Only a non-sensitive boolean flag (`dropvault_authenticated`) is stored in `sessionStorage`—the passcode itself is **never** written to browser storage.
- **Direct large-file uploads (up to 500 MB)** using `@vercel/blob/client` with `multipart: true`, avoiding Next.js API payload size limits and server memory buffering.
- **Live upload progress** with percentage indicator, byte counter, progress bar, and explicit states (`Preparing upload`, `Uploading`, `Processing`, `Upload complete`, `Upload failed`).
- **Client & server validation** for maximum size (`524,288,000` bytes / 500 MB) and allowed MIME types (ZIP, RAR, 7Z, PDF, MP4, `image/*`, `audio/*`).
- **One-click link copying** with Clipboard API and graceful fallback selection if clipboard permissions are denied.
- **Permanent deletion** guarded by a confirmation modal, server-side authorization, and strict HTTPS `*.blob.vercel-storage.com` URL validation.
- **No database required** — Vercel Blob serves as the sole storage layer.

---

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router)
- [React](https://react.dev/) & TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/postcss`)
- [`@vercel/blob`](https://vercel.com/docs/storage/vercel-blob)
- [`lucide-react`](https://lucide.dev/)

---

## Project Structure

```text
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   └── route.ts        # Session check, passcode login, logout
│   │   ├── upload/
│   │   │   └── route.ts        # Vercel Blob handleUpload token handler
│   │   └── delete/
│   │       └── route.ts        # Strict URL validation + del() handler
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                # Main application UI
├── components/
│   ├── AuthGate.tsx            # Passcode unlock screen
│   ├── Header.tsx              # Top navigation with status and logout
│   ├── ShareCard.tsx           # Share URL, Copy Link, Delete Now + modal
│   ├── Toast.tsx               # Transient status notifications
│   ├── UploadProgress.tsx      # Progress bar and upload lifecycle UI
│   └── UploadZone.tsx          # Drag-and-drop and file picker
├── lib/
│   ├── auth.ts                 # Timing-safe passcode, HMAC session, URL guard
│   ├── constants.ts            # Size limits, MIME allow-list, keys
│   └── utils.ts                # Formatting, validation, MIME normalization
├── .env.local.example
├── .gitignore
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json
└── README.md
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Create a Vercel Blob Store

1. Open the [Vercel Dashboard](https://vercel.com/dashboard) and navigate to **Storage**.
2. Click **Create Database → Blob**.
3. Give the store a name (e.g., `dropvault-files`) and select **Public** access (required so generated URLs are shareable).
4. Once created, open the store's **.env.local** tab and copy the value of `BLOB_READ_WRITE_TOKEN`.

### 3. Configure Environment Variables

Copy `.env.local.example` to `.env.local`:

```bash
cp .env.local.example .env.local
```

Fill in both required values:

```env
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxxxxxxxx
ADMIN_PASSCODE=your_strong_random_passcode
```

- `BLOB_READ_WRITE_TOKEN`: Token obtained from your Vercel Blob store.
- `ADMIN_PASSCODE`: A strong administrator passcode used to authorize logins, uploads, and deletions. Rotating this value automatically invalidates all active session cookies.

> **Security:** Neither variable uses the `NEXT_PUBLIC_` prefix and neither is ever exposed to client bundles. `.env.local` is ignored by Git.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Note on `onUploadCompleted` locally:** Vercel Blob sends the completion webhook only to publicly reachable URLs. During local development on `localhost`, file uploads still succeed end-to-end and return the public Blob URL to the browser, though the server-side `onUploadCompleted` log only fires in deployed environments or when using a tunnel (e.g., ngrok or Vercel CLI tunnel).

### 5. Build & Start for Production

```bash
npm run build
npm run start
```

---

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository into [Vercel](https://vercel.com/new).
3. In **Project Settings → Environment Variables**, add:
   - `BLOB_READ_WRITE_TOKEN` (automatically added if you connect the Blob store to the project via **Storage**)
   - `ADMIN_PASSCODE`
4. Deploy the project. Vercel automatically provisions HTTPS (so the `Secure` session cookie attribute is active) and enables `onUploadCompleted` callbacks.

---

## Configuration Notes

- **Next.js (`next.config.ts`)**: Sets baseline security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`) and disables `X-Powered-By`. No `images.remotePatterns` are configured because file previews are intentionally omitted.
- **TypeScript (`tsconfig.json`)**: Runs in `strict` mode with the `@/*` path alias mapped to the project root.
- **API Authorization**:
  - `POST /api/upload` validates either the explicit `passcode` inside `clientPayload` or the `HttpOnly` signed session cookie (never falls back to the cookie if a wrong explicit passcode is supplied).
  - `DELETE /api/delete` validates authorization first, then enforces `https:`, no credentials, standard port, and `*.blob.vercel-storage.com` hostname before calling `del(url)`.

---

## Storage & Transfer Note

Deleting files frees up your Vercel Blob Hobby storage allocation (**1 GB**). However, file downloads still count toward the **10 GB/month** transfer allowance—deleting a file does not reverse transfer already consumed.
