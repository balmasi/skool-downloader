import path from 'path';

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

/**
 * Turns remote text into a single safe path segment.
 *
 * Titles come from the course platform, so they are treated as untrusted:
 * separators, control characters and Windows-reserved names are neutralised,
 * and the result is never empty, "." or "..".
 */
export function sanitizeName(value: string, maxLength = 120): string {
    let name = String(value)
        .replace(/[\/\\?%*:|"<>\x00-\x1f\x7f]/g, '-')
        .trim()
        .replace(/[. ]+$/, '');

    if (name.length === 0 || /^\.+$/.test(name)) {
        name = 'untitled';
    }

    if (WINDOWS_RESERVED.test(name)) {
        name = `_${name}`;
    }

    return name.substring(0, maxLength).replace(/[. ]+$/, '') || 'untitled';
}

/**
 * Returns the resolved target, or throws if it is not baseDir itself or
 * something below it.
 */
export function assertInside(baseDir: string, target: string): string {
    const base = path.resolve(baseDir);
    const resolved = path.resolve(target);
    const relative = path.relative(base, resolved);

    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
        throw new Error(`Refusing to use a path outside ${base}: ${resolved}`);
    }

    return resolved;
}
