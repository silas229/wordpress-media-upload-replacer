<?php
/**
 * Plugin Name: Media Upload Replacer
 * Description: Replace existing media files during upload while preserving their attachment IDs.
 * Author URI: https://profiles.wordpress.org/silas2209/
 * Author: Silas Meyer
 * Version: 1.0.0
 * Requires at least: 6.4
 * Requires PHP: 8.1
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: media-upload-replacer
 * Domain Path: /languages
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/includes/class-media-replacement.php';

add_action(
	'init',
	static function (): void {
		load_plugin_textdomain( 'media-upload-replacer', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
	}
);

( static function (): void {
	$media_replacement = new Media_Upload_Replacer();
	$media_replacement->register();
	add_action(
		'rest_api_init',
		static function () use ( $media_replacement ): void {
			require_once __DIR__ . '/includes/class-media-rest-upload.php';
			$rest_upload = new Media_Upload_Replacer_Rest( $media_replacement );
			add_filter( 'rest_dispatch_request', array( $rest_upload, 'dispatch' ), 10, 4 );
		}
	);
} )();
