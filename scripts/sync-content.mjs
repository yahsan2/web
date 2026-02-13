import fs from 'fs';
import path from 'path';
import { parse as parseYaml } from 'yaml';

const SCRIPT_DIR = path.dirname(new URL(import.meta.url).pathname);
const PODCASTS_DIR = path.resolve(SCRIPT_DIR, '../../podcasts');
const EPISODES_OUT = path.resolve(SCRIPT_DIR, '../src/content/episodes');
const BLOG_OUT = path.resolve(SCRIPT_DIR, '../src/content/blog');

function isApproved(status) {
  if (status.version === 2) {
    const s = status.contents?.spotify?.status;
    const b = status.contents?.blog?.status;
    return ['approved', 'published'].includes(s) || ['approved', 'published'].includes(b);
  }
  return status.approval?.approved === true;
}

function extractTitle(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : 'Untitled';
}

function buildFrontmatter(fields) {
  const lines = ['---'];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      lines.push(`${key}: [${value.map(v => `"${v}"`).join(', ')}]`);
    } else if (typeof value === 'boolean') {
      lines.push(`${key}: ${value}`);
    } else {
      lines.push(`${key}: "${value}"`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}

function main() {
  if (!fs.existsSync(PODCASTS_DIR)) {
    console.log(`podcasts/ not found at ${PODCASTS_DIR}, skipping sync.`);
    return;
  }

  fs.mkdirSync(EPISODES_OUT, { recursive: true });
  fs.mkdirSync(BLOG_OUT, { recursive: true });

  // Clean existing generated content
  for (const dir of [EPISODES_OUT, BLOG_OUT]) {
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.md')) fs.unlinkSync(path.join(dir, f));
    }
  }

  const entries = fs.readdirSync(PODCASTS_DIR, { withFileTypes: true });
  const episodes = entries
    .filter(e => e.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(e.name))
    .map(e => e.name)
    .sort();

  let synced = 0;

  for (const episodeId of episodes) {
    const episodeDir = path.join(PODCASTS_DIR, episodeId);
    const statusPath = path.join(episodeDir, 'status.yaml');

    if (!fs.existsSync(statusPath)) continue;

    const status = parseYaml(fs.readFileSync(statusPath, 'utf-8'));

    if (!isApproved(status)) {
      console.log(`  skip: ${episodeId} (not approved)`);
      continue;
    }

    const title = status.title || episodeId;
    const description = status.version === 2
      ? (status.contents?.blog?.metadata?.description || status.contents?.spotify?.metadata?.description || '')
      : '';
    const tags = status.version === 2
      ? (status.contents?.blog?.metadata?.tags || [])
      : [];

    // Episode entry (podcast)
    const transcriptPath = path.join(episodeDir, 'work/transcript.md');
    const hasTranscript = fs.existsSync(transcriptPath);
    let transcriptBody = '';
    if (hasTranscript) {
      transcriptBody = fs.readFileSync(transcriptPath, 'utf-8');
    }

    const episodeFm = buildFrontmatter({
      title,
      date: episodeId,
      description,
      hasTranscript,
    });

    const episodeBody = hasTranscript
      ? transcriptBody.replace(/^#\s+.+$/m, '').trim()
      : '';

    fs.writeFileSync(
      path.join(EPISODES_OUT, `${episodeId}.md`),
      `${episodeFm}\n\n${episodeBody}\n`
    );

    // Blog entry
    const blogPaths = [
      path.join(episodeDir, 'blog/article.md'),
      path.join(episodeDir, 'work/blog.md'),
    ];
    const blogPath = blogPaths.find(p => fs.existsSync(p));

    if (blogPath) {
      const blogRaw = fs.readFileSync(blogPath, 'utf-8');
      const blogTitle = extractTitle(blogRaw) || title;
      const blogBody = blogRaw.replace(/^#\s+.+$/m, '').trim();

      const blogFm = buildFrontmatter({
        title: blogTitle,
        date: episodeId,
        description,
        tags,
      });

      fs.writeFileSync(
        path.join(BLOG_OUT, `${episodeId}.md`),
        `${blogFm}\n\n${blogBody}\n`
      );
    }

    synced++;
    console.log(`  sync: ${episodeId} - ${title}`);
  }

  console.log(`\nSynced ${synced} episode(s).`);
}

main();
