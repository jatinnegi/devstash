// Mock data for the dashboard UI. Temporary until the database is wired up.
// Shapes loosely follow the Prisma schema in context/project-overview.md (§6).

export type ContentType = "TEXT" | "URL" | "FILE";

export interface MockUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isPro: boolean;
}

export interface MockItemType {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  isSystem: boolean;
  itemCount: number;
}

export interface MockCollection {
  id: string;
  name: string;
  description: string;
  isFavorite: boolean;
  itemCount: number;
  defaultTypeId: string;
  typeIds: string[];
  updatedAt: string;
}

export interface MockItem {
  id: string;
  title: string;
  description: string;
  contentType: ContentType;
  content: string | null;
  language: string | null;
  url: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  itemTypeId: string;
  collectionIds: string[];
  tags: string[];
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const currentUser: MockUser = {
  id: "user_1",
  name: "John Doe",
  email: "demo@devstash.io",
  image: null,
  isPro: true,
};

export const itemTypes: MockItemType[] = [
  {
    id: "type_snippet",
    name: "snippet",
    slug: "snippets",
    icon: "Code",
    color: "#3b82f6",
    isSystem: true,
    itemCount: 24,
  },
  {
    id: "type_prompt",
    name: "prompt",
    slug: "prompts",
    icon: "Sparkles",
    color: "#8b5cf6",
    isSystem: true,
    itemCount: 18,
  },
  {
    id: "type_command",
    name: "command",
    slug: "commands",
    icon: "Terminal",
    color: "#f97316",
    isSystem: true,
    itemCount: 15,
  },
  {
    id: "type_note",
    name: "note",
    slug: "notes",
    icon: "StickyNote",
    color: "#fde047",
    isSystem: true,
    itemCount: 12,
  },
  {
    id: "type_file",
    name: "file",
    slug: "files",
    icon: "File",
    color: "#6b7280",
    isSystem: true,
    itemCount: 5,
  },
  {
    id: "type_image",
    name: "image",
    slug: "images",
    icon: "Image",
    color: "#ec4899",
    isSystem: true,
    itemCount: 3,
  },
  {
    id: "type_link",
    name: "link",
    slug: "links",
    icon: "Link",
    color: "#10b981",
    isSystem: true,
    itemCount: 8,
  },
];

export const collections: MockCollection[] = [
  {
    id: "col_react",
    name: "React Patterns",
    description: "Common React patterns and hooks",
    isFavorite: true,
    itemCount: 12,
    defaultTypeId: "type_snippet",
    typeIds: ["type_snippet", "type_note", "type_link"],
    updatedAt: "2026-12-12T10:00:00.000Z",
  },
  {
    id: "col_python",
    name: "Python Snippets",
    description: "Useful Python code snippets",
    isFavorite: false,
    itemCount: 8,
    defaultTypeId: "type_snippet",
    typeIds: ["type_snippet", "type_note"],
    updatedAt: "2026-12-11T10:00:00.000Z",
  },
  {
    id: "col_context",
    name: "Context Files",
    description: "AI context files for projects",
    isFavorite: true,
    itemCount: 5,
    defaultTypeId: "type_file",
    typeIds: ["type_file", "type_note"],
    updatedAt: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "col_interview",
    name: "Interview Prep",
    description: "Technical interview preparation",
    isFavorite: false,
    itemCount: 24,
    defaultTypeId: "type_note",
    typeIds: ["type_note", "type_snippet", "type_link", "type_prompt"],
    updatedAt: "2026-12-09T10:00:00.000Z",
  },
  {
    id: "col_git",
    name: "Git Commands",
    description: "Frequently used git commands",
    isFavorite: true,
    itemCount: 15,
    defaultTypeId: "type_command",
    typeIds: ["type_command", "type_note"],
    updatedAt: "2026-12-08T10:00:00.000Z",
  },
  {
    id: "col_ai",
    name: "AI Prompts",
    description: "Curated AI prompts for coding",
    isFavorite: false,
    itemCount: 18,
    defaultTypeId: "type_prompt",
    typeIds: ["type_prompt", "type_snippet", "type_note"],
    updatedAt: "2026-12-07T10:00:00.000Z",
  },
];

export const items: MockItem[] = [
  {
    id: "item_use_auth",
    title: "useAuth Hook",
    description: "Custom authentication hook for React applications",
    contentType: "TEXT",
    content:
      "export function useAuth() {\n  const [user, setUser] = useState<User | null>(null);\n  useEffect(() => {\n    getSession().then(setUser);\n  }, []);\n  return { user, isSignedIn: !!user };\n}",
    language: "typescript",
    url: null,
    isFavorite: true,
    isPinned: true,
    itemTypeId: "type_snippet",
    collectionIds: ["col_react"],
    tags: ["react", "auth", "hooks"],
    lastUsedAt: "2026-12-13T09:00:00.000Z",
    createdAt: "2026-01-15T10:00:00.000Z",
    updatedAt: "2026-01-15T10:00:00.000Z",
  },
  {
    id: "item_api_error",
    title: "API Error Handling Pattern",
    description: "Fetch wrapper with exponential backoff retry logic",
    contentType: "TEXT",
    content:
      "async function fetchWithRetry(url: string, retries = 3): Promise<Response> {\n  for (let i = 0; i < retries; i++) {\n    const res = await fetch(url);\n    if (res.ok) return res;\n    await new Promise((r) => setTimeout(r, 2 ** i * 500));\n  }\n  throw new Error(`Failed after ${retries} retries`);\n}",
    language: "typescript",
    url: null,
    isFavorite: false,
    isPinned: true,
    itemTypeId: "type_snippet",
    collectionIds: ["col_react", "col_interview"],
    tags: ["api", "error-handling", "fetch"],
    lastUsedAt: "2026-12-12T15:00:00.000Z",
    createdAt: "2026-01-12T10:00:00.000Z",
    updatedAt: "2026-01-12T10:00:00.000Z",
  },
  {
    id: "item_code_review_prompt",
    title: "Code Review Prompt",
    description: "Thorough code review focusing on bugs and readability",
    contentType: "TEXT",
    content:
      "Review the following code. Point out bugs, edge cases, and readability issues. Suggest concrete fixes with code examples.",
    language: null,
    url: null,
    isFavorite: true,
    isPinned: false,
    itemTypeId: "type_prompt",
    collectionIds: ["col_ai"],
    tags: ["ai", "code-review"],
    lastUsedAt: "2026-12-11T12:00:00.000Z",
    createdAt: "2026-01-10T10:00:00.000Z",
    updatedAt: "2026-01-10T10:00:00.000Z",
  },
  {
    id: "item_git_undo",
    title: "Undo Last Commit",
    description: "Undo the last commit but keep the changes staged",
    contentType: "TEXT",
    content: "git reset --soft HEAD~1",
    language: "bash",
    url: null,
    isFavorite: false,
    isPinned: false,
    itemTypeId: "type_command",
    collectionIds: ["col_git"],
    tags: ["git"],
    lastUsedAt: "2026-12-10T08:00:00.000Z",
    createdAt: "2026-01-08T10:00:00.000Z",
    updatedAt: "2026-01-08T10:00:00.000Z",
  },
  {
    id: "item_list_comprehension",
    title: "Dict Comprehension",
    description: "Build a dictionary from two lists",
    contentType: "TEXT",
    content: "result = {k: v for k, v in zip(keys, values)}",
    language: "python",
    url: null,
    isFavorite: false,
    isPinned: false,
    itemTypeId: "type_snippet",
    collectionIds: ["col_python"],
    tags: ["python"],
    lastUsedAt: "2026-12-09T08:00:00.000Z",
    createdAt: "2026-01-06T10:00:00.000Z",
    updatedAt: "2026-01-06T10:00:00.000Z",
  },
  {
    id: "item_big_o_note",
    title: "Big-O Cheat Sheet",
    description: "Time complexity of common data structure operations",
    contentType: "TEXT",
    content:
      "## Arrays\n- Access: O(1)\n- Search: O(n)\n\n## Hash maps\n- Insert / lookup: O(1) average",
    language: null,
    url: null,
    isFavorite: false,
    isPinned: false,
    itemTypeId: "type_note",
    collectionIds: ["col_interview"],
    tags: ["interview", "algorithms"],
    lastUsedAt: null,
    createdAt: "2026-01-05T10:00:00.000Z",
    updatedAt: "2026-01-05T10:00:00.000Z",
  },
  {
    id: "item_react_docs",
    title: "React Docs",
    description: "Official React documentation",
    contentType: "URL",
    content: null,
    language: null,
    url: "https://react.dev",
    isFavorite: false,
    isPinned: false,
    itemTypeId: "type_link",
    collectionIds: ["col_react"],
    tags: ["react", "docs"],
    lastUsedAt: "2026-12-08T08:00:00.000Z",
    createdAt: "2026-01-04T10:00:00.000Z",
    updatedAt: "2026-01-04T10:00:00.000Z",
  },
];
