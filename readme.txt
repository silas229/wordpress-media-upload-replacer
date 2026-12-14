=== Media Upload Replacer ===
Requires at least: 6.4
Requires PHP: 8.1
Stable tag: 1.0.0
License: GPLv2 or later

Replace existing media files during upload while preserving their attachment IDs.

== Description ==

The plugin works immediately when activated and has no settings page. A unique matching filename replaces the existing file. The attachment ID, title, alt text and existing associations are retained.

Supported upload paths include WordPress Media Library and editor AJAX uploads, the browser uploader, and multipart or raw requests to the `/wp/v2/media` REST endpoint. CSV imports, plugin and theme installations, URL sideloads and third-party upload implementations are not intercepted.

Matching uses the sanitized filename including its extension, including the original filename of scaled images. New filenames follow the standard WordPress upload path. Ambiguous matches, insufficient permissions and errors are rejected. Only local files inside the uploads directory are replaced, and the MIME type must match.

Existing files and metadata are backed up before replacement and restored after caught failures. A separate backup is recommended. Image or CDN caches may need to be cleared. See dokumentation.md for details.

== Changelog ==

= 1.0.0 =
* Standalone automatic media replacement without settings, including WordPress media and REST media uploads.
