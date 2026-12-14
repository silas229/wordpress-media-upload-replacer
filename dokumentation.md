# Media Upload Replacer

Version 1.0.0 requires WordPress 6.4 or newer and PHP 8.1 or newer. The plugin works independently of other plugins and is active immediately upon activation, without settings. Deactivate the plugin to disable replacement.

## Behavior

Uploads through the WordPress Media Library, editor and `/wp/v2/media` REST endpoint are matched against existing attachments by sanitized filename and extension. Supported paths include AJAX and multiple uploads, the Media Library browser uploader, the legacy editor browser uploader, and multipart and raw REST uploads. CSV imports, plugin and theme installations, URL sideloads and custom third-party upload paths are excluded.

A unique match replaces the existing file. The attachment ID, editorial metadata and existing associations are preserved. Ambiguous matches fail explicitly; unmatched files follow the normal WordPress upload path. Matching is case-sensitive and includes the original filename of WordPress-scaled images.

**Warning:** Activation immediately enables overwriting. A matching upload can affect every page using the existing attachment. Back up the site before replacing large numbers of files.

## Security and recovery

Replacement requires `upload_files` and permission to edit the existing attachment. WordPress validates uploads and file types; the MIME type must match the existing attachment. Only existing local files inside the uploads directory are replaced; symbolic links are rejected. A file lock prevents concurrent replacement of the same original file.

Before overwriting, originals, known image sizes, image-edit backups and relevant metadata are temporarily backed up. Metadata and image sizes are regenerated after replacement. Caught failures trigger a restoration attempt. If restoration fails, backups are retained and their location is written to the PHP error log. A hard process termination is not transactionally protected.

Image-edit backups are removed after successful replacement. Browser, page or CDN caches may serve old content for unchanged URLs. Stored URLs may change if WordPress scales an image differently.

## Translations

The plugin uses English source strings and includes a German translation in `languages/`. The template and compiled German catalog are generated with WP-CLI:

```sh
wp i18n make-pot . languages/media-upload-replacer.pot --domain=media-upload-replacer --exclude=tests --skip-js
wp i18n make-mo languages/media-upload-replacer-de_DE.po
```

## Tests

The standalone PHP tests require no WordPress database:

```sh
php tests/media-replacement.php
php tests/rest-upload.php
```
