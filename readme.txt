=== Media Upload Replacer ===
Contributors: silas2209
Tags: media, replace, upload, bulk, attachments
Requires at least: 6.4
Tested up to: 7.2
Requires PHP: 8.1
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Replace existing media files during upload while preserving their attachment IDs.

== Description ==

**Replace multiple files in a single upload.** Unlike media replacement plugins that require opening and replacing each item individually, Media Upload Replacer matches a batch of uploaded filenames to existing media automatically.

The plugin works immediately when activated and has no settings page. A unique matching filename replaces the existing file. The attachment ID, title, alt text and existing associations are retained.

Supported upload paths include WordPress Media Library and editor AJAX uploads, the Media Library and legacy editor browser uploaders, and multipart or raw requests to the `/wp/v2/media` REST endpoint. CSV imports, plugin and theme installations, URL sideloads and third-party upload implementations are not intercepted.

Matching uses the sanitized filename including its extension, including the original filename of scaled images, and is case-sensitive. New filenames follow the standard WordPress upload path. Ambiguous matches, insufficient permissions and errors are rejected.

**Warning:** Activation immediately enables overwriting. A matching upload affects all pages using the existing attachment. Back up the site before replacing large numbers of files.

Replacement requires `upload_files` and permission to edit the existing attachment. WordPress validates the upload; its MIME type must match. Only existing local files inside the uploads directory are replaced; symbolic links are rejected. A file lock prevents concurrent replacement of the same original.

Before overwriting, originals, known image sizes, image-edit backups and relevant metadata are temporarily backed up. Metadata and image sizes are regenerated after replacement. Caught failures trigger a restoration attempt. If restoration fails, backups are retained and their location is written to the PHP error log. A hard process termination is not transactionally protected. Image-edit backups are removed after successful replacement.

Browser, page or CDN caches may serve old content for unchanged URLs. Stored URLs may change if WordPress scales an image differently.

The plugin has English source strings and includes a German translation in `languages/`. The directory icon combines the `image` and `replace` icons from `@wordpress/icons`; the original `media` and `replace` design is preserved in `assets/backup/`.

== Installation ==

1. Install and activate the plugin.
2. Upload files with matching names through a supported media uploader. Multiple files can be uploaded together.
3. Deactivate the plugin to disable automatic replacement.

== Development ==

Author profiles: [WordPress.org](https://profiles.wordpress.org/silas2209/) and [GitHub](https://github.com/silas229).

Regenerate the translation template and German MO file with WP-CLI:

`wp i18n make-pot . languages/media-upload-replacer.pot --domain=media-upload-replacer --exclude=tests --skip-js`

`wp i18n make-mo languages/media-upload-replacer-de_DE.po`

Run the standalone tests with `php tests/bootstrap.php`, `php tests/media-replacement.php` and `php tests/rest-upload.php`.

The test scripts are CLI-only and reject web requests with HTTP 403. Exclude `tests/`, `.git/` and `assets/backup/` from release packages. WordPress compatibility has been tested up to 7.2, as confirmed by the maintainer; standalone tests alone do not establish WordPress compatibility.

For WordPress.org, publish the icon files from `assets/` in the repository's top-level `assets` directory, alongside `trunk/`.

=== Automated WordPress tests ===

Install Node.js 22.13 or newer and start Docker. From the plugin directory, run:

`npm ci`

`npm run env:start`

`npm test`

`npm run env:stop`

The suite keeps the three standalone checks and adds five PHPUnit integration tests plus three HTTP upload tests. Integration tests use real WordPress database queries, capabilities, files and image sizes; they cover image and document replacement, identity preservation, ambiguous filenames and rollback. HTTP tests exercise authenticated multipart/raw REST uploads, AJAX bulk replacement, nonce rejection, anonymous access rejection and the HTML uploader using Node's built-in test runner. No browser or Chromium installation is needed.

wp-env creates separate WordPress installations and databases. PHPUnit runs only in `tests-cli` against `tests-wordpress`; HTTP tests use the separate wp-env instance at `http://localhost:8899`, never the normal site. Both contain disposable test data. HTTP fixtures are deleted after each test. Stop the containers after use. Never point these tests at a site with real media.

Run individual suites with `npm run test:standalone`, `npm run test:integration` or `npm run test:http`. Override WordPress/PHP with `WP_ENV_CORE=WordPress/WordPress#6.4 WP_ENV_PHP_VERSION=8.1 npm run env:start`; keep those variables set for subsequent wp-env commands. The defaults are WordPress 7.2 and PHP 8.5. Use fresh disposable wp-env data when switching to an older WordPress version: newer database schemas and password hashes are not downgrade-compatible. CI starts each matrix entry with fresh data.

GitHub Actions runs the suites on pushes, pull requests and manual dispatch, using WordPress 6.4/PHP 8.1 and WordPress 7.2/PHP 8.5. Failed runs retain test/setup and WordPress logs for seven days. The repository root must be this plugin directory.

Development dependencies are locked in `package-lock.json` and `composer.lock`; Composer runs inside the test container, so no local PHP/Composer installation is required. Also exclude `node_modules/`, `vendor/`, `.github/`, `.wp-env*.json`, `package*.json`, `composer.*`, `phpunit.xml.dist` and test reports from release packages.

The setup follows the [WordPress PHPUnit testing guide](https://developer.wordpress.org/news/2025/12/how-to-add-automated-unit-tests-to-your-wordpress-plugin/) and the official [wp-env documentation](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-env/). The HTTP layer deliberately uses no browser automation.

== Changelog ==

= 1.0.0 =
* Runs isolated WordPress integration and HTTP upload tests in GitHub Actions.
* Adds WordPress.org and GitHub author profile links.
* Standalone automatic media replacement without settings, including WordPress media and REST media uploads.
* Highlights bulk replacement and includes a WordPress directory icon based on `@wordpress/icons`.
* Updates the directory icon with image symbols and retains the original design as a backup.
* Restricts standalone tests to CLI execution and isolates plugin initialization variables from the global scope.
* Declares testing up to WordPress 7.2 and adds contributor, discovery and license metadata.
