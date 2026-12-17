// Mock sidebar user. Temporary until Auth.js provides the session user.

import type { SidebarUser } from "@/types/sidebar";

export const currentUser: SidebarUser = {
  name: "John Doe",
  email: "demo@devstash.io",
  image: null,
};
