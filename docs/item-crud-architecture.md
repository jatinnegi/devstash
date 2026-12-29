# Item CRUD Architecture

A design for creating, reading, updating and deleting all 7 item types with one set of code. Written on 2026-12-25 against the current codebase.

**This is a proposal; none of it is built yet**, except where a section says "exists". Code blocks are sketches that have not been compiled or run. For the types themselves, see [item-types.md](item-types.md).

## Summary

- **One action file** (`src/actions/items.ts`) holds every mutation. It never branches on a type name such as "snippet".
- **One query file** (`src/lib/db/items.ts`, exists) holds every read. Server components call it directly.
- **One dynamic route** (`/items/[type]`) lists the items of any type.
- **One drawer and one form** adapt to the type. All display differences live in components.
- **Validation depends on the content type** (`TEXT`, `URL` or `FILE`), not on the item type. This gives 3 cases instead of 7.

```mermaid
flowchart LR
    P["/items/[type] page"] --> Q[lib/db/items.ts]
    P --> L[ItemList → ItemCard]
    P --> DL[ItemDrawerLoader]
    DL --> Q
    DL --> D[ItemDrawer + ItemForm]
    D --> A[actions/items.ts]
    A --> V[validations/items.ts]
    A --> DB[(Postgres)]
    Q --> DB
    A -. "refresh()" .-> P
```

## File structure

| File                                         | Status | Role                                                      |
| -------------------------------------------- | ------ | --------------------------------------------------------- |
| `src/actions/items.ts`                       | New    | `createItem`, `updateItem`, `setItemFlags`, `deleteItem`  |
| `src/lib/db/items.ts`                        | Extend | Add `getItemTypeBySlug`, `getItemsByType`, `getItemById`  |
| `src/lib/validations/items.ts`               | New    | Zod schemas, one per content type                         |
| `src/lib/item-types.ts`                      | Extend | Add `getItemContentType`                                  |
| `src/types/item.ts`                          | New    | `ItemDetail`, the full item shown in the drawer           |
| `src/app/(app)/items/[type]/page.tsx`        | New    | List page for every type                                  |
| `src/app/(app)/items/[type]/loading.tsx`     | New    | Skeleton, also the Suspense boundary the route needs      |
| `src/components/items/ItemCard.tsx`          | Move   | From `src/components/dashboard/`, now shared              |
| `src/components/items/ItemList.tsx`          | New    | List of cards, or the empty state                         |
| `src/components/items/ItemDrawerLoader.tsx`  | New    | Server component that loads the item for the drawer       |
| `src/components/items/ItemDrawer.tsx`        | New    | View and edit an item                                     |
| `src/components/items/NewItemButton.tsx`     | New    | Opens the create drawer from the `TopBar`                 |
| `src/components/items/ItemForm.tsx`          | New    | Create and edit form                                      |
| `src/components/items/ItemContentFields.tsx` | New    | Form fields that depend on the type                       |
| `src/components/items/ItemContentView.tsx`   | New    | Read-only content that depends on the type                |
| `src/components/items/DeleteItemDialog.tsx`  | New    | Delete confirmation                                       |
| `src/proxy.ts`                               | Extend | Add `/items/:path*` to the matcher                        |

`ItemForm`, `ItemDrawer`, `ItemList` and `ItemCard` are the names in the project overview. The other component names are suggestions.

## Where type-specific logic lives

| Question                                      | Answered in                                           |
| --------------------------------------------- | ----------------------------------------------------- |
| What icon, color, slug and content type?      | `src/lib/item-types.ts`                               |
| Which fields are allowed and required?        | `src/lib/validations/items.ts`, per content type      |
| Which inputs does the form show?              | `ItemContentFields`                                   |
| How is the content displayed?                 | `ItemContentView`                                     |
| Who owns it, and how is it saved?             | `src/actions/items.ts`, the same for every type       |

Adding a text type then needs a new constant and perhaps a display case, with no change to the actions.

Validation is the one rule that cannot live only in components. Server Actions can be called directly, and the database does not check that a link has a `url` or that a snippet has `content`.

## Routing: `/items/[type]`

`[type]` is the **slug** (`snippets`), not the name (`snippet`). The sidebar already links to these URLs, which currently return a 404.

1. `src/proxy.ts` redirects signed-out visitors to `/sign-in`. Its matcher covers only `/dashboard` and `/profile` today, so `/items/:path*` must be added. `getCurrentUserId()` also redirects, as a second check.
2. The page reads the slug from `params`, which is a promise in Next.js 16.
3. `getItemTypeBySlug` finds a system type or one of the user's own types. An unknown slug calls `notFound()`.
4. `getItemsByType` loads the items, and `ItemList` renders them.

```tsx
export default async function ItemsPage({ params, searchParams }: PageProps<"/items/[type]">) {
  const [{ type: slug }, { item }, userId] = await Promise.all([
    params,
    searchParams,
    getCurrentUserId(),
  ]);

  const itemType = await getItemTypeBySlug(userId, slug);
  if (!itemType) notFound();

  const items = await getItemsByType(userId, itemType.id);

  return (
    <>
      <ItemList items={items} />
      <Suspense>
        <ItemDrawerLoader itemId={item} />
      </Suspense>
    </>
  );
}
```

- **`loading.tsx` is required in practice.** The project uses `cacheComponents`, so `params` and user data must be read inside a Suspense boundary. The dashboard already solves it this way.
- **Don't add `generateStaticParams`.** The page depends on the signed-in user.
- **Unknown slugs will probably return status 200, not 404.** The response starts streaming before `notFound()` runs. The not-found page still shows, and Next.js adds a `noindex` tag.

## Reading items

These functions follow the existing pattern in `src/lib/db/items.ts`: `userId` is the first argument and is part of every query.

| Function                             | Returns                                                                                |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| `getItemTypeBySlug(userId, slug)`    | The type, or null. Prefers the system type if a custom type has the same slug          |
| `getItemsByType(userId, itemTypeId)` | Card data, using the existing `DASHBOARD_ITEM_SELECT` (no `content`)                   |
| `getItemById(userId, itemId)`        | An `ItemDetail` with content, tags and collections, or null if missing or not theirs   |

Only `getItemById` loads `content`, so lists stay small.

### Opening the drawer

`ItemCard` already links to `?item=<id>`. Layouts cannot read search params, so **each page** that shows items renders `<ItemDrawerLoader>`. The loader checks that the value is a single string, calls `getItemById`, and renders nothing when the result is null.

This keeps reads in server components, and links to an item work after a reload. The cost is that opening an item also runs the page's own queries again. If that feels slow on the dashboard, the alternative is one client drawer in the layout that fetches the item itself, but that needs a read endpoint outside `lib/db`.

Closing the drawer removes only the `item` parameter and leaves any others in place.

## Mutations

All actions are in `src/actions/items.ts` and return the project's standard result, `{ success: true, data } | { success: false, error, fieldErrors? }`.

| Action                            | What it does                                                            |
| --------------------------------- | ----------------------------------------------------------------------- |
| `createItem({ itemTypeId, ... })` | Validates, checks plan limits, creates the item with its tags           |
| `updateItem(itemId, input)`       | Validates against the item's stored content type, replaces tags         |
| `setItemFlags(itemId, flags)`     | Sets `isFavorite` and/or `isPinned`, without sending the whole form     |
| `deleteItem(itemId)`              | Deletes the item; its collection links go with it (cascade)             |

Each action does the same steps in the same order:

1. Get the user with `getCurrentUserId()`, outside the `try/catch`, because it can redirect by throwing.
2. Work out the content type **on the server**.
3. Validate the input with the schema for that content type.
4. Write to the database, scoped by `userId`.
5. Call `refresh()` and return the result. The component shows the toast.

```ts
export async function updateItem(itemId: string, input: unknown): Promise<ItemActionResult> {
  const userId = await getCurrentUserId();
  try {
    const item = await prisma.item.findFirst({
      where: { id: itemId, userId },
      select: { contentType: true },
    });
    if (!item) return { success: false, error: "Item not found." };

    const parsed = ITEM_SCHEMAS[item.contentType].safeParse(input);
    if (!parsed.success) return toValidationError(parsed.error);

    const { tags, ...fields } = parsed.data;
    await prisma.item.update({
      where: { id: itemId, userId },
      data: { ...fields, tags: { set: [], connectOrCreate: toTagWrites(userId, tags) } },
    });
  } catch (error) {
    console.error("Updating the item failed", error);
    return { success: false, error: "Could not save the item. Please try again." };
  }

  refresh();
  return { success: true, data: { id: itemId } };
}
```

### Rules for the actions

- **Never accept `userId` or `contentType` from the client.** `createItem` looks up `itemTypeId` among the system types and the user's own types, then gets the content type from `getItemContentType`. The `ItemType` table does not store it.
- **Put `userId` in the `where` of every write**, not only in the read before it. Prisma 7 accepts extra fields next to `id` in `update`. For deletes, `deleteMany({ where: { id, userId } })` plus a check of `count` avoids an exception when nothing matches.
- **Check ownership of related records.** If the form sends collection IDs, confirm that they belong to the user. The foreign key only checks that the collection exists.
- **An item keeps its type after creation.** Changing a snippet into a link would mean dropping or converting its content. The overview doesn't ask for it.

### Why `refresh()`

`refresh()` from `next/cache` reloads the current route after an action. The design relies on it to update the list, open drawer and sidebar counts together. The app has no `"use cache"` data, so there is nothing to invalidate with `revalidatePath`. If `"use cache"` is added to item queries later, use `updateTag` or `revalidatePath` as well.

After a delete, the component also closes the drawer so that the URL no longer points to a deleted item.

## Validation

All types share a base schema, and each content type adds its own fields:

| Schema | Used by                        | Adds to the base (`title`, `description`, `tags`)        |
| ------ | ------------------------------ | -------------------------------------------------------- |
| `TEXT` | snippet, prompt, command, note | `content` (required), `language` (optional)              |
| `URL`  | link                           | `url` (required), `content` (optional notes)             |
| `FILE` | file, image                    | Object key of the upload, `fileName`, `fileSize`         |

- `z.object` drops unknown fields, so a link can never be saved with a `language`. This enforces the "must be null" rules without extra code.
- Restrict `url` to `http` and `https`, for example with `z.url({ protocol: /^https?$/ })`. Otherwise, a saved `javascript:` address could become a clickable link.
- Do not trim `content`, because leading spaces matter in code. Only reject it when it is blank.
- Turn empty optional fields into `null`, so the database doesn't hold a mix of `""` and `null`.
- The form uses the same schemas for instant errors, as the auth forms do. The server check is the one that counts.

## Components

Server components load data. Client components handle interaction.

| Component           | Kind   | Responsibility                                                                     |
| ------------------- | ------ | ---------------------------------------------------------------------------------- |
| `ItemList`          | Server | Renders the cards, or `EmptyState`                                                 |
| `ItemCard`          | Server | Exists. One layout for every type; color and icon come from the type               |
| `ItemDrawerLoader`  | Server | Loads the item and renders the drawer                                              |
| `ItemDrawer`        | Client | `Sheet` with the header, favorite, pin, copy, edit and delete; switches view/edit  |
| `NewItemButton`     | Client | Replaces the display-only button in the `TopBar`; opens `ItemForm` in a `Sheet`    |
| `ItemForm`          | Client | Shared fields, submit, field errors and toasts; create or edit                     |
| `ItemContentFields` | Client | Chooses inputs by type                                                             |
| `ItemContentView`   | Either | Chooses the display by type                                                        |
| `DeleteItemDialog`  | Client | Confirms with `AlertDialog`, then calls `deleteItem`                               |

How the two adapting components differ by type:

| Type        | `ItemContentFields`                         | `ItemContentView`                             |
| ----------- | ------------------------------------------- | --------------------------------------------- |
| snippet     | Code input, language                        | Highlighted code                              |
| command     | Code input, language                        | Highlighted code                              |
| prompt      | Markdown input                              | Rendered Markdown                             |
| note        | Markdown input                              | Rendered Markdown                             |
| link        | URL input, optional notes                   | Link that opens in a new tab, notes           |
| file        | Upload                                      | File name, size, download                     |
| image       | Upload                                      | Image preview                                 |

- On `/items/[type]`, the create form can start with that page's type selected. Elsewhere, the user picks a type.
- The form can start with a plain text area. Monaco Editor (for snippets and commands) and a Markdown renderer are not installed; adding them later changes only these two components.
- If Markdown is rendered, raw HTML in it must be disabled or sanitized.
- `FormField` in `src/components/auth/` supports only `Input`. The item form also needs a labelled text area.
- Keep using `useId` for field IDs. Next.js keeps visited pages mounted, so fixed IDs can collide.

## Files and images

These two types need more than the shared flow, so build them after the other five:

1. The upload goes through `/api/upload` and R2, as described in the overview. Neither exists yet.
2. `createItem` must confirm that the uploaded object belongs to the user, and read its real size from R2 instead of trusting the client.
3. `deleteItem` must also delete the R2 object. This applies to account deletion too, which currently removes only database rows.

Until then, leave `FILE` out of the schemas and hide both types in the create form. `/items/files` and `/items/images` can still show their empty lists.

## Plan limits

`src/lib/plan.ts` is described in the overview but does not exist yet. `createItem` is where the checks belong: 50 items on the free plan, and Pro for file and image. Both stay off while `ENFORCE_PLAN_LIMITS` is not `"true"`. Read `isPro` from the database, since the session doesn't contain it.

## Risks to check while building

- **Slow writes on Neon.** Saving an item with tags makes Prisma run several statements in one transaction. Other transactions in this project took 4–5 seconds and failed at Prisma's default timeouts, so they use `maxWait: 10s, timeout: 20s`. Test creating and updating items with tags, and use the same options if needed.
- **Two requests creating the same new tag.** `connectOrCreate` can then fail with a unique constraint error (`P2002`). Retrying once is enough.
- **Drawer flicker.** Check that opening an item doesn't replace the list with the `loading.tsx` skeleton.
- **Sidebar counts.** Check that they update after a create and a delete, and are still correct after moving to another page.

## Suggested build order

1. `/items/[type]` list page, the proxy matcher, and moving `ItemCard`
2. Drawer in view mode, with favorite and pin
3. Create for text types and links
4. Edit and delete
5. Code editor (Monaco) and Markdown
6. Files and images

## Open questions

The overview doesn't answer these:

1. **What counts as "used" for `lastUsedAt`?** It sorts the recent items, but nothing sets it yet. Suggestion: opening or copying an item.
2. **Are tags case-sensitive?** `React` and `react` are different tags today. Suggestion: trim and lowercase them.
3. **What happens to tags that no item uses?** They stay in the database after an edit or delete. Suggestion: leave them for now.
4. **Do long lists need pages?** Pro users can have unlimited items. Suggestion: add a limit with "load more" before launch.
5. **Upload limits.** Maximum size, file types and storage quota are already listed as undecided in the overview (§13).

## Sources

- `context/project-overview.md`, `context/coding-standards.md`, `context/screenshots/dashboard-ui-drawer.png`
- `docs/item-types.md`. The research prompt lists `docs/content-types.md`, which does not exist.
- `src/lib/item-types.ts`. The research prompt lists `src/lib/constants.tsx`, which does not exist.
- `prisma/schema.prisma`, `src/lib/db/`, `src/actions/profile.ts`, `src/proxy.ts`, and the existing dashboard, layout and auth components
- Next.js 16.5.1 docs bundled in `node_modules/next/dist/docs`: dynamic routes, layouts, `refresh`, `revalidatePath`, `notFound`
- Generated Prisma client types and the installed Zod types, to confirm the API options used above
