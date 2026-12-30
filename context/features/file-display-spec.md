# File List View Spec

## Goal

Update file item cards across our application.

## Requirements

- Instead of a generic file icon, display a relevant icon based on file type using extension name. Use the generic file icon for any unknown file type as a safe fallback
- Add file size in the item card
- Add a download button in the item card, which triggers direct download (stop propagation to prevent item drawer from getting displayed)
- Use your best judgement on placement for file size and download button
