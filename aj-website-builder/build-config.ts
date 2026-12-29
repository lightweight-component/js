import { join, relative, resolve, sep } from 'node:path';
import { lstatSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

interface BuildResult {
  directories: { output: string };
  results: Array<{ outputPath?: string }>;
  outputMode: string;
}

const hash = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex');

// 仅清理上一次构建生成且未经外部修改的 HTML，保留手工放入输出目录的资源。
function updateManifest({ directories, results, outputMode }: BuildResult): void {
  if (outputMode !== 'fs') return;
  const root: string = resolve(directories.output);
  const manifest: string = join(root, '.aj-output.json');
  const previous: Record<string, string> = lstatSync(manifest, { throwIfNoEntry: false })?.isFile()
    ? JSON.parse(readFileSync(manifest, 'utf8'))
    : {};
  const next: Record<string, string> = {};
  for (const result of results) {
    if (!result.outputPath) continue;
    const key: string = relative(root, result.outputPath).split(sep).join('/');
    next[key] = hash(result.outputPath);
  }
  for (const [key, digest] of Object.entries(previous)) {
    if (key in next || !/^[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*\.html$/u.test(key)) continue;
    const parts: string[] = key.split('/');
    const file: string | undefined = parts.pop()!;
    let dir: string = root;
    if (
      !parts.every((part) => {
        dir = join(dir, part);
        return lstatSync(dir, { throwIfNoEntry: false })?.isDirectory();
      })
    )
      continue;
    const path: string = join(dir, file);
    if (!lstatSync(path, { throwIfNoEntry: false })?.isFile() || hash(path) !== digest) continue;
    unlinkSync(path);
    while (dir !== root) {
      try {
        rmdirSync(dir);
      } catch {
        break;
      }
      dir = resolve(dir, '..');
    }
  }
  writeFileSync(manifest, JSON.stringify(next, null, 2));
}

export default function (config: { on(event: string, handler: typeof updateManifest): void }): {
  dir: { input: string; output: string };
  templateFormats: string[];
} {
  config.on('eleventy.after', updateManifest);
  return { dir: { input: 'templates', output: '_site' }, templateFormats: ['11ty.js'] };
}
