# File Upload with Cloudflare R2

## Overview

Add file and image upload functionality using Cloudflare R2 storage. The browser uploads files directly to R2 with a presigned URL, because Vercel rejects request bodies over 4.5 MB by default.

## Requirements

- Create upload API route that returns a presigned R2 upload URL (see Upload Flow)
- Stick to lib/db/items.ts for prisma/db functions
- Create FileUpload component with drag-and-drop
- Update create item modal to use FileUpload for file/image types
- Delete files from R2 when items are deleted
- Delete all of an account's files from R2 when the account is deleted
- Create download proxy API route (avoids CORS issues)
- Add download button in ItemDrawer for file types
- Show upload progress indicator
- Display image preview for images, file info for files

## Upload Flow

1. The browser sends the file's name, type and size to the upload API route, not the file itself
2. The server checks the session, extension, MIME type and size, then returns a storage key that starts with the user's ID and a presigned `PUT` URL that expires after a few minutes
3. The browser uploads the file directly to R2 with that URL and shows the progress
4. When the user clicks Create, the server checks that the key belongs to the user and checks the stored file's real size and type in R2, then creates the item

## Security

- Never trust the size and type sent by the browser: check the stored file before creating the item
- The download route only returns files of items owned by the signed-in user
- Uploaded files never open as pages on our domain: the download route sends them as downloads, and SVGs are only shown as image previews (they can contain scripts)
- R2 credentials stay on the server

## R2 Bucket CORS

Already configured in Cloudflare. It must allow `PUT` with the `Content-Type` header from every address that uploads files:

- `http://localhost:3000`
- `http://localhost:3001`
- `https://devstash-eight-khaki.vercel.app`

Uploads fail from any other address, such as Vercel preview deployments or a future custom domain, until it is added.

## Out of Scope

- Cleaning up files that were uploaded but never saved as an item (for example, when the dialog is closed before clicking Create)

## File Constraints

| Type   | Max Size | Extensions                                                                       |
| ------ | -------- | -------------------------------------------------------------------------------- |
| Images | 5 MB     | `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.svg`                                 |
| Files  | 10 MB    | `.pdf`, `.txt`, `.md`, `.json`, `.yaml`, `.yml`, `.xml`, `.csv`, `.toml`, `.ini` |

## MIME Types

**Images:**

- `image/png`
- `image/jpeg`
- `image/gif`
- `image/webp`
- `image/svg+xml`

**Files:**

- `application/pdf`
- `text/plain`
- `text/markdown`
- `application/json`
- `application/x-yaml`, `text/yaml`
- `application/xml`, `text/xml`
- `text/csv`
- `application/toml`
- `text/plain` (for `.ini`)
