import { describe, expect, it } from "vitest";

import {
  getCollectionHighlights,
  getItemHighlights,
  searchCollections,
  searchItems,
} from "@/lib/search";
import type { HighlightSegment, SearchItem } from "@/types/search";

const SNIPPET = { id: "type1", name: "snippet", slug: "snippets", icon: "Code", color: "#3b82f6" };
const LINK = { id: "type2", name: "link", slug: "links", icon: "Link", color: "#10b981" };

function createItem(id: string, data: Partial<SearchItem>): SearchItem {
  return { id, title: id, tags: [], itemType: SNIPPET, contentPreview: null, ...data };
}

const ITEMS = [
  createItem("docs", {
    title: "Tailwind CSS docs",
    itemType: LINK,
    contentPreview: "https://tailwindcss.com/docs",
  }),
  createItem("auth", {
    title: "useAuth Hook",
    tags: ["react", "session"],
    contentPreview: "const { data } = useSession();",
  }),
  createItem("context", { title: "Context Provider", contentPreview: "Docker is not used here" }),
  createItem("docker", { title: "Docker Compose", tags: ["devops"] }),
];

function searchIds(query: string): string[] {
  return searchItems(ITEMS, query).map((item) => item.id);
}

describe("searchItems", () => {
  it.each(["", "   "])("returns all items in their order for the empty query %j", (query) => {
    expect(searchIds(query)).toEqual(["docs", "auth", "context", "docker"]);
  });

  it.each([
    ["part of the title", "compose", "docker"],
    ["the title in another case", "DOCKER COMPOSE", "docker"],
    ["the title with missing letters", "tlwind", "docs"],
    ["the title with swapped letters", "tialwind", "docs"],
    ["a tag", "devops", "docker"],
    ["the type", "link", "docs"],
    ["the plural of the type", "links", "docs"],
    ["the content preview", "usesession", "auth"],
  ])("finds an item by %s", (_name, query, id) => {
    expect(searchIds(query)[0]).toBe(id);
  });

  it("ranks a title match above a content match", () => {
    expect(searchIds("docker")).toEqual(["docker", "context"]);
  });

  it("needs every word to match, in any order and field", () => {
    expect(searchIds("hook react snippet")).toEqual(["auth"]);
    expect(searchIds("hook devops")).toEqual([]);
  });

  it("doesn't search the content preview fuzzily", () => {
    // Its letters appear in this order in "Docker is not used here".
    expect(searchIds("dkrntsd")).toEqual([]);
  });

  it("returns nothing when no item matches", () => {
    expect(searchIds("zzz")).toEqual([]);
  });
});

describe("searchCollections", () => {
  const collections = [
    { id: "col1", name: "AI Workflows", itemCount: 3 },
    { id: "col2", name: "React Patterns", itemCount: 1 },
  ];

  it("finds collections by a fuzzy match of their name", () => {
    expect(searchCollections(collections, "rct pattern")).toEqual([collections[1]]);
  });

  it("returns all collections for an empty query", () => {
    expect(searchCollections(collections, "")).toEqual(collections);
  });
});

// The text with the highlighted parts in brackets.
function toText(segments: HighlightSegment[] | null | undefined): string | undefined {
  return segments?.map(({ text, isMatch }) => (isMatch ? `[${text}]` : text)).join("");
}

describe("getItemHighlights", () => {
  const item = createItem("auth", {
    title: "useAuth Hook",
    tags: ["react", "session"],
    contentPreview: "const { data } = useSession(); // Reads the session",
  });

  it("highlights nothing and shows no tags for an empty query", () => {
    const highlights = getItemHighlights(item, " ");

    expect(toText(highlights.title)).toBe("useAuth Hook");
    expect(toText(highlights.type)).toBe("Snippet");
    expect(toText(highlights.contentPreview)).toBe(item.contentPreview);
    expect(highlights.matchedTags).toEqual([]);
  });

  it("highlights each word where it matched", () => {
    const highlights = getItemHighlights(item, "hook snippets raect");

    expect(toText(highlights.title)).toBe("useAuth [Hook]");
    expect(toText(highlights.type)).toBe("[Snippet]");
    expect(highlights.matchedTags.map(toText)).toEqual(["[r]ea[ct]"]);
  });

  it("highlights other places that contain the word as typed", () => {
    const highlights = getItemHighlights(item, "session");

    expect(highlights.matchedTags.map(toText)).toEqual(["[session]"]);
    expect(toText(highlights.contentPreview)).toBe(
      "const { data } = use[Session](); // Reads the [session]",
    );
  });

  it("starts the content preview near a match that is further in", () => {
    const { contentPreview } = getItemHighlights(item, "reads");

    expect(toText(contentPreview)).toBe("…= useSession(); // [Reads] the session");
  });

  it("returns no content preview when the item has none", () => {
    expect(getItemHighlights(ITEMS[3], "docker").contentPreview).toBeNull();
  });
});

describe("getCollectionHighlights", () => {
  it("highlights the matching letters of every word", () => {
    expect(toText(getCollectionHighlights("AI Workflows", "workfolws ai"))).toBe(
      "[AI] [Workf]lo[ws]",
    );
  });
});
