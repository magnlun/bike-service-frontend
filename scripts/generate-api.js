#!/usr/bin/env node

/**
 * Script to generate TanStack Query API client from OpenAPI specification
 * 
 * Usage:
 *   pnpm generate:api <OPENAPI_URL> [OUTPUT_DIR]
 * 
 * Examples:
 *   pnpm generate:api https://api.example.com/openapi.json
 *   pnpm generate:api https://api.example.com/openapi.json src/api
 */

import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = resolve(__dirname, '..');

const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Error: OpenAPI URL is required');
  console.error('\nUsage: pnpm generate:api <OPENAPI_URL> [OUTPUT_DIR]');
  console.error('\nExamples:');
  console.error('  pnpm generate:api https://api.example.com/openapi.json');
  console.error('  pnpm generate:api https://api.example.com/openapi.json src/api');
  process.exit(1);
}

const openApiUrl = args[0];
const outputDir = args[1] || 'src/api';

async function validateOpenApiEndpoint(url) {
  try {
    const response = await fetch(url);
    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();
    
    // Check if it's YAML format (starts with "openapi:" or "swagger:")
    const isYaml = text.trim().startsWith('openapi:') || text.trim().startsWith('swagger:');
    const isOpenApiContentType = contentType.includes('openapi') || contentType.includes('yaml') || contentType.includes('yml');
    
    // Try to parse as JSON and check for OpenAPI indicators
    try {
      const json = JSON.parse(text);
      if (!json.openapi && !json.swagger) {
        console.warn('⚠️  Warning: The endpoint does not appear to return an OpenAPI specification.');
        console.warn('   Expected JSON with "openapi" or "swagger" field.');
        console.warn('   Common OpenAPI endpoints:');
        console.warn('     - /openapi.json');
        console.warn('     - /swagger.json');
        console.warn('     - /api/schema/');
        console.warn('     - /docs/openapi.json');
        console.warn('\n   Continuing anyway...\n');
      } else if (json.swagger && !json.openapi) {
        console.warn('⚠️  Warning: Detected Swagger 2.0 format. This tool requires OpenAPI 3.x.');
        console.warn('   Please convert your Swagger spec to OpenAPI 3.x format.\n');
      } else {
        console.log('✅ Detected OpenAPI JSON specification\n');
      }
    } catch (e) {
      // Not JSON, check if it's YAML
      if (isYaml || isOpenApiContentType) {
        console.log('✅ Detected OpenAPI YAML specification\n');
      } else if (!contentType.includes('json') && !isYaml && !isOpenApiContentType) {
        console.error('❌ Error: The endpoint does not appear to return an OpenAPI specification.');
        console.error(`   Content-Type: ${contentType}`);
        console.error('   Expected JSON or YAML format with "openapi" or "swagger" field.\n');
        process.exit(1);
      }
    }
  } catch (error) {
    console.warn(`⚠️  Warning: Could not pre-validate endpoint: ${error.message}`);
    console.warn('   Continuing anyway...\n');
  }
}

async function generateApi() {
  console.log(`Generating TanStack Query API from: ${openApiUrl}`);
  console.log(`Output directory: ${outputDir}\n`);

  // Pre-validate that the endpoint returns an OpenAPI spec
  await validateOpenApiEndpoint(openApiUrl);

  try {
    execSync(
      `npx openapi-qraft --plugin tanstack-query-react --plugin openapi-typescript "${openApiUrl}" --output-dir "${outputDir}"`,
      {
        cwd: projectRoot,
        stdio: 'inherit',
      }
    );
    console.log('\n✅ API generation completed successfully!');
  } catch (error) {
    console.error('\n❌ API generation failed.');
    console.error('   Make sure the endpoint returns a valid OpenAPI 3.x specification.');
    process.exit(1);
  }
}

generateApi().catch((error) => {
  console.error('❌ Unexpected error:', error.message);
  process.exit(1);
});

