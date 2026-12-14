const { before, afterEach, test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { randomUUID, createHash } = require( 'node:crypto' );
const { PNG } = require( 'pngjs' );

const baseURL = new URL( process.env.WP_TEST_URL || 'http://localhost:8899' );
assert.ok( [ 'localhost', '127.0.0.1' ].includes( baseURL.hostname ), 'HTTP-Tests dürfen nur gegen eine lokale wp-env-Instanz laufen.' );
let cookie;
let restNonce;
let uploadNonce;
const attachments = new Set();

function image( width, height ) {
	const png = new PNG( { width, height } );
	for ( let i = 0; i < png.data.length; i += 4 ) {
		png.data.set( [ width % 255, height % 255, 100, 255 ], i );
	}
	return PNG.sync.write( png );
}

function request( path, options = {} ) {
	return fetch( new URL( path, baseURL ), {
		...options,
		headers: { Cookie: cookie || '', 'X-WP-Nonce': restNonce || '', ...options.headers },
		signal: AbortSignal.timeout( 30000 ),
	} );
}

async function upload( name, contents ) {
	const form = new FormData();
	form.set( 'file', new Blob( [ contents ], { type: 'image/png' } ), name );
	const response = await request( '/?rest_route=/wp/v2/media', { method: 'POST', body: form } );
	const body = await response.json();
	assert.equal( response.status, 201, JSON.stringify( body ) );
	attachments.add( body.id );
	return body;
}

async function fileHash( url ) {
	const response = await request( url );
	assert.equal( response.status, 200 );
	return createHash( 'sha256' ).update( Buffer.from( await response.arrayBuffer() ) ).digest( 'hex' );
}

before( async () => {
	const response = await fetch( new URL( '/wp-login.php', baseURL ), {
		method: 'POST',
		redirect: 'manual',
		headers: { Cookie: 'wordpress_test_cookie=WP%20Cookie%20check' },
		body: new URLSearchParams( { log: 'admin', pwd: 'password', testcookie: '1' } ),
		signal: AbortSignal.timeout( 30000 ),
	} );
	assert.equal( response.status, 302, 'Anmeldung an der isolierten wp-env-Instanz fehlgeschlagen.' );
	cookie = response.headers.getSetCookie().map( ( value ) => value.split( ';', 1 )[ 0 ] ).join( '; ' );
	assert.match( cookie, /wordpress_logged_in_/ );
	const nonceResponse = await request( '/wp-admin/admin-ajax.php?action=rest-nonce' );
	assert.equal( nonceResponse.status, 200 );
	restNonce = await nonceResponse.text();
	assert.match( restNonce, /^[a-z0-9]{10}$/i );
	const page = await request( '/wp-admin/media-new.php?browser-uploader' );
	const html = await page.text();
	uploadNonce = html.match( /name="_wpnonce"\s+value="([^"]+)"/ )?.[ 1 ];
	assert.ok( uploadNonce, 'Das echte WordPress-Uploadformular muss einen Nonce enthalten.' );
} );

afterEach( async () => {
	for ( const id of attachments ) {
		const response = await request( `/?rest_route=/wp/v2/media/${ id }&force=true`, { method: 'DELETE' } );
		assert.equal( response.status, 200, `Testmedium ${ id } konnte nicht gelöscht werden.` );
		attachments.delete( id );
	}
} );

test( 'REST: Multipart und Rohdaten ersetzen dieselbe ID und regenerieren Bildgrößen', async () => {
	const name = `http-rest-${ randomUUID() }.png`;
	const original = await upload( name, image( 640, 480 ) );
	const thumbnailHash = await fileHash( original.media_details.sizes.thumbnail.source_url );
	const updated = await upload( name, image( 480, 640 ) );
	assert.equal( updated.id, original.id );
	assert.equal( updated.media_details.width, 480 );
	assert.equal( updated.media_details.height, 640 );
	assert.notEqual( await fileHash( updated.media_details.sizes.thumbnail.source_url ), thumbnailHash );

	const bytes = image( 500, 300 );
	const response = await request( '/?rest_route=/wp/v2/media', {
		method: 'POST',
		headers: { 'Content-Type': 'image/png', 'Content-Disposition': `attachment; filename="${ name }"` },
		body: bytes,
	} );
	const raw = await response.json();
	assert.equal( response.status, 201, JSON.stringify( raw ) );
	assert.equal( raw.id, original.id );
	assert.equal( raw.media_details.width, 500 );
	assert.equal( await fileHash( raw.source_url ), createHash( 'sha256' ).update( bytes ).digest( 'hex' ) );

	const denied = await fetch( new URL( '/?rest_route=/wp/v2/media', baseURL ), {
		method: 'POST',
		headers: { 'Content-Type': 'image/png', 'Content-Disposition': `attachment; filename="${ name }"` },
		body: image( 300, 300 ),
		signal: AbortSignal.timeout( 30000 ),
	} );
	assert.equal( denied.status, 401 );
	const invalid = await request( '/?rest_route=/wp/v2/media', {
		method: 'POST',
		headers: { 'Content-Type': 'image/png', 'Content-Disposition': `attachment; filename="${ name }"` },
		body: Buffer.from( 'This is not a PNG image.' ),
	} );
	const invalidBody = await invalid.json();
	assert.equal( invalid.status, 500, JSON.stringify( invalidBody ) );
	assert.equal( invalidBody.code, 'rest_upload_sideload_error' );
	assert.equal( await fileHash( raw.source_url ), createHash( 'sha256' ).update( bytes ).digest( 'hex' ) );
} );

test( 'AJAX: Zwei Uploads ersetzen beide bestehenden Medien; ungültige Nonces werden abgewiesen', async () => {
	const items = await Promise.all( [ 1, 2 ].map( async () => {
		const name = `http-bulk-${ randomUUID() }.png`;
		return { name, original: await upload( name, image( 640, 480 ) ) };
	} ) );
	for ( const { name, original } of items ) {
		const form = new FormData();
		form.set( 'action', 'upload-attachment' );
		form.set( '_wpnonce', uploadNonce );
		form.set( 'async-upload', new Blob( [ image( 480, 640 ) ], { type: 'image/png' } ), name );
		const response = await request( '/wp-admin/async-upload.php', { method: 'POST', body: form } );
		const body = await response.json();
		assert.equal( response.status, 200, JSON.stringify( body ) );
		assert.equal( body.success, true, JSON.stringify( body ) );
		assert.equal( body.data.id, original.id );
		assert.equal( body.data.width, 480 );
		assert.equal( body.data.height, 640 );
		const before = await fileHash( original.source_url );
		form.set( '_wpnonce', 'invalid' );
		const denied = await request( '/wp-admin/async-upload.php', { method: 'POST', body: form } );
		assert.equal( denied.status, 403 );
		assert.equal( await fileHash( original.source_url ), before );
	}
} );

test( 'HTML-Uploader: Das echte Uploadformular ersetzt das Medium ohne neue Attachment-ID', async () => {
	const name = `http-browser-${ randomUUID() }.png`;
	const original = await upload( name, image( 640, 480 ) );
	const bytes = image( 480, 640 );
	const form = new FormData();
	form.set( '_wpnonce', uploadNonce );
	form.set( 'html-upload', 'Upload' );
	form.set( 'async-upload', new Blob( [ bytes ], { type: 'image/png' } ), name );
	const response = await request( '/wp-admin/media-new.php', { method: 'POST', body: form, redirect: 'manual' } );
	assert.equal( response.status, 302 );
	assert.equal( new URL( response.headers.get( 'location' ), baseURL ).pathname, '/wp-admin/upload.php' );
	assert.equal( await fileHash( original.source_url ), createHash( 'sha256' ).update( bytes ).digest( 'hex' ) );
	const media = await request( `/?rest_route=/wp/v2/media&search=${ encodeURIComponent( name.replace( '.png', '' ) ) }` );
	const results = await media.json();
	assert.deepEqual( results.map( ( item ) => item.id ), [ original.id ] );
} );
