import { MetadataRoute } from "next";
import { SUBJECTS, allGrades, topicsForGrade } from "@/lib/subjects";
import { BLOG_POSTS } from "@/lib/blog";
import { SUBJECT_HUBS } from "@/lib/blogNav";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || "https://aethelsystems.com";
  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, priority: 1 },
    { url: `${base}/pricing`, priority: 0.8 },
    { url: `${base}/worksheets`, priority: 0.9 },
    { url: `${base}/teachers`, priority: 0.8 },
    { url: `${base}/parents`, priority: 0.8 },
    { url: `${base}/students`, priority: 0.8 },
    { url: `${base}/chess`, priority: 0.6 },
    { url: `${base}/bloom`, priority: 0.7 },
    { url: `${base}/bloom/safety`, priority: 0.5 },
    { url: `${base}/about`, priority: 0.6 },
    { url: `${base}/safety`, priority: 0.6 },
    { url: `${base}/ai`, priority: 0.6 },
    { url: `${base}/contact`, priority: 0.4 },
    { url: `${base}/blog`, priority: 0.7 },
    { url: `${base}/terms`, priority: 0.2 },
    { url: `${base}/privacy`, priority: 0.2 },
  ];

  for (const hub of SUBJECT_HUBS) {
    entries.push({ url: `${base}/blog/subject/${hub.slug}`, priority: 0.6 });
  }
  for (const post of BLOG_POSTS) {
    entries.push({ url: `${base}/blog/${post.slug}`, lastModified: post.updated || post.date, priority: 0.6 });
  }

  for (const s of SUBJECTS) {
    entries.push({ url: `${base}/worksheets/${s.id}`, priority: 0.7 });
    for (const g of allGrades()) {
      const topics = topicsForGrade(s.id, g);
      if (topics.length === 0) continue;
      entries.push({ url: `${base}/worksheets/${s.id}/${g}`, priority: 0.6 });
      for (const t of topics) {
        entries.push({ url: `${base}/worksheets/${s.id}/${g}/${t.id}`, priority: 0.5 });
      }
    }
  }

  return entries;
}
