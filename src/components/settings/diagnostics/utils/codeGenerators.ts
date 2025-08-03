
export const generateJSONBasicAuthSetupCode = (): string => {
  return `
Steps to install JSON Basic Authentication plugin:

1. Download the plugin:
   https://github.com/WP-API/Basic-Auth

2. Install via WordPress admin:
   - Go to Plugins → Add New → Upload Plugin
   - Select the downloaded ZIP file
   - Click "Install Now" then "Activate"

3. Alternative manual installation:
   - Extract the ZIP file
   - Upload the 'basic-auth' folder to /wp-content/plugins/
   - Activate the plugin in WordPress admin

4. Verify installation:
   - The plugin should appear in your Plugins list as "JSON Basic Authentication"
   - No additional configuration is required

5. Test the connection:
   - Use your WordPress admin username and password
   - The plugin will handle REST API authentication automatically
  `.trim();
};

export const generateRestApiEnableCode = (): string => {
  return `
// Enable REST API in WordPress (functions.php)
add_filter( 'rest_authentication_errors', function( $errors ) {
  return $errors;
});
  `.trim();
};

export const generateBasicAuthSetupCode = (): string => {
  return `
// Install JSON Basic Authentication plugin
// 1. Download from: https://github.com/WP-API/Basic-Auth
// 2. Upload to /wp-content/plugins/
// 3. Activate in WordPress admin
  `.trim();
};

export const generateCorsFixCode = (): string => {
  return `
// Fix CORS issues in WordPress (functions.php)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
  `.trim();
};
