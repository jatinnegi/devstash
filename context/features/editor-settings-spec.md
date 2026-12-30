# Editor Preferences Settings

## Overview

Add editor preferences section to settings page with auto-save to database.

## Requirements

- Font size dropdown: 12, 13, 14, 16, 18 and 20 (default 12)
- Tab size dropdown: 2, 4 and 8 (default 2)
- Word wrap toggle (default: on)
- Minimap toggle (default: off)
- Theme dropdown: vs, vs-dark, github-light, github-dark, solarized-light, solarized dark (vs/vs-dark default themes)
- Store in JSON column `editorPreferences` on User model
- Create and run a migration for the database (Never db push)
- Create server action to update preferences
- Apply settings to Monaco editor component
- Auto-save on change (no save button)
- Show success toast on save
- Create EditorPreferencesContext for client components