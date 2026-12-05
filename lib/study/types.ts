import { z } from "zod";

export function slugOf(owner: string, repo: string): string {
  return `${owner}-${repo}`.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
}

export const RepoStudySchema = z.object({
  slug: z.string().min(1),
  repo: z.object({
    fullName: z.string().min(1),
    owner: z.string().min(1),
    name: z.string().min(1),
    url: z.string().url(),
    homepage: z.string().nullable(),
    description: z.string().nullable(),
    language: z.string().nullable(),
    license: z.string().nullable(),
    stars: z.number().int().nonnegative(),
    topics: z.array(z.string()),
    defaultBranch: z.string().min(1),
    commit: z.string().nullable(),
    pushedAt: z.string().nullable(),
    analyzedAt: z.string().min(1),
  }),
  summary: z.object({
    headline: z.string().min(1),
    overview: z.string().min(1),
    category: z.string().min(1),
    audience: z.array(z.string()),
    tags: z.array(z.string()),
  }),
  features: z.array(
    z.object({
      name: z.string().min(1),
      summary: z.string().min(1),
      howItWorks: z.string().min(1),
      files: z.array(z.string()),
      highlights: z.array(z.string()).optional(),
    }),
  ),
  architecture: z.object({
    overview: z.string().min(1),
    entryPoints: z.array(
      z.object({
        path: z.string().min(1),
        role: z.string().min(1),
      }),
    ),
    components: z.array(
      z.object({
        name: z.string().min(1),
        role: z.string().min(1),
        files: z.array(z.string()),
      }),
    ),
    dataFlow: z.array(z.string()),
  }),
  keyFiles: z.array(
    z.object({
      path: z.string().min(1),
      role: z.string().min(1),
    }),
  ),
  techStack: z.object({
    stacks: z.array(z.string()),
    runtimes: z.array(z.string()),
    packageManagers: z.array(z.string()),
    services: z.array(z.string()),
    envVars: z.array(
      z.object({
        name: z.string().min(1),
        secret: z.boolean(),
        optional: z.boolean(),
      }),
    ),
  }),
});

export type RepoStudy = z.infer<typeof RepoStudySchema>;

export const CatalogEntrySchema = z.object({
  slug: z.string().min(1),
  fullName: z.string().min(1),
  url: z.string().url(),
  headline: z.string().min(1),
  overview: z.string().min(1),
  category: z.string().min(1),
  language: z.string().nullable(),
  stars: z.number().int().nonnegative(),
  stacks: z.array(z.string()),
  tags: z.array(z.string()),
  featureCount: z.number().int().nonnegative(),
  analyzedAt: z.string().min(1),
});

export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;

export const CatalogSchema = z.object({
  updatedAt: z.string().min(1),
  items: z.array(CatalogEntrySchema),
});

export type Catalog = z.infer<typeof CatalogSchema>;

export const RepoBriefSchema = z.object({
  slug: z.string().min(1),
  fetchedAt: z.string().min(1),
  repoMeta: z.object({
    fullName: z.string().min(1),
    description: z.string().nullable(),
    defaultBranch: z.string().min(1),
    language: z.string().nullable(),
    stars: z.number().int().nonnegative(),
    license: z.string().nullable(),
    htmlUrl: z.string().url(),
    pushedAt: z.string(),
    topics: z.array(z.string()),
    archived: z.boolean(),
    homepage: z.string().nullable(),
    sizeKb: z.number().optional(),
  }),
  branch: z.string().min(1),
  commit: z.string().nullable(),
  source: z.enum(["archive", "api-fallback"]),
  fileCount: z.number().int().nonnegative(),
  unpackedCount: z.number().int().nonnegative(),
  skipped: z.array(
    z.object({
      reason: z.string(),
      count: z.number().int().nonnegative(),
      examples: z.array(z.string()),
    }),
  ),
  detectedStack: z.object({
    stacks: z.array(z.string()),
    runtimes: z.array(z.string()),
    packageManagers: z.array(z.string()),
    services: z.array(z.string()),
    envVars: z.array(
      z.object({
        name: z.string(),
        secret: z.boolean(),
        optional: z.boolean(),
      }),
    ),
  }),
  paths: z.array(z.string()),
});

export type RepoBrief = z.infer<typeof RepoBriefSchema>;
