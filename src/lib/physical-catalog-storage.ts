import type { IndexDescription } from "mongodb";

export const physicalCatalogCollection = "physical_invitation_products";

export const physicalCatalogIndexes: IndexDescription[] = [
  {
    key: { collection: 1, code: 1 },
    unique: true,
    name: "physical_collection_code",
  },
  { key: { slug: 1 }, unique: true, name: "physical_slug" },
  { key: { id: 1 }, unique: true, name: "physical_id" },
  {
    key: { status: 1, code: 1, collection: 1 },
    name: "physical_published_code",
  },
  {
    key: { status: 1, collection: 1, code: 1 },
    name: "physical_published_collection_code",
  },
];
