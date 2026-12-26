import * as z from "zod";

// Item IDs are cuids: letters and digits only.
export const itemIdSchema = z.string().regex(/^[a-z0-9]{1,64}$/i);
