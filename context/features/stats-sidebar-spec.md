# Stats Sidebar Spec

## Overview

Update the sidebar section in our main dashboard. Both types and collections section should retrieve data from database instead of using mock data with some minor UI changes.

## Requirements

- Display stats pertaining to database data for both sections
- Keep the item types order the same
- In collections, update the UI for favorites by rearranging the star icon to first, then the name of the collection and in the right most add the stat number representing the number of items under the favorited collection
- For recent, update the UI as each collection should show a colored circle based on the most-used item type in that collection
- Update the @src/lib/db/items.ts and add all the required database functions. Use the collections file for reference if needed

## References

- @src/lib/db/collections.ts
