# Pagination

## Overview

Add pagination for items and collections listings with numbered page links.

## Requirements

- Add pagination to /items/[type], /collections and /collections/[id] pages
- Pagination controls at bottom with page numbers and prev/next links
- Disable (grey out) prev/next when not available
- Use constants: ITEMS_PER_PAGE = 24, COLLECTIONS_PER_PAGE = 24
- Dashboard limits: DASHBOARD_COLLECTIONS_LIMIT = 6, DASHBOARD_RECENT_ITEMS_LIMIT = 10
- Do not fetch all resources at once. Only fetch the amount that a page requires

## Note

In most file items we display 1 or 2 items per row, in images or collections page we display 1, 2 or 3 items per row depending on screen size and sidebar status. Ensure the items per page factors in that we don't want to keep any empty space (except the last page). For example, a limit of 4 items per page might not be ideal as images can display upto 3 items per row, so in page 1 it would display first 3 items in the first row and 1 item in the second row with rest of the row being empty, even though there are more items in the second page.