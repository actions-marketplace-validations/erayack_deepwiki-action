const fetch = require('node-fetch');

const REQUEST_TIMEOUT = parseInt(process.env.REQUEST_TIMEOUT) || 30000;
const RETRY_ATTEMPTS = parseInt(process.env.RETRY_ATTEMPTS) || 3;
const USER_AGENT = process.env.USER_AGENT || 'DeepWiki-Crawler/1.0';

// Add proper error handling
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Retry logic with exponential backoff
async function fetchWithRetry(url, options = {}, retries = RETRY_ATTEMPTS) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, {
        timeout: REQUEST_TIMEOUT,
        ...options,
        headers: {
          'User-Agent': USER_AGENT,
          ...options.headers
        }
      });

      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After') || Math.pow(2, i) * 1000;
        console.log(`Rate limited. Waiting ${retryAfter}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, retryAfter));
        continue;
      }

      return response;
    } catch (error) {
      if (i === retries - 1) throw error;
      const delay = Math.pow(2, i) * 1000;
      console.log(`Request failed, retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

async function checkRepoExistsOnDeepWiki(repoIdentifier) {
  // Extract org/repo from different input formats
  let orgRepo = '';

  if (repoIdentifier.startsWith('https://github.com/')) {
    const url = new URL(repoIdentifier);
    const pathParts = url.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 2) {
      orgRepo = `${pathParts[0]}/${pathParts[1]}`;
    }
  } else if (repoIdentifier.startsWith('https://deepwiki.com/')) {
    const url = new URL(repoIdentifier);
    const pathParts = url.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 2) {
      orgRepo = `${pathParts[0]}/${pathParts[1]}`;
    }
  } else if (repoIdentifier.includes('/')) {
    const parts = repoIdentifier.split('/');
    if (parts.length === 2 && parts[0] && parts[1]) {
      orgRepo = repoIdentifier;
    }
  }

  if (!orgRepo) {
    console.error('Invalid repository identifier format');
    process.exit(1);
  }

  console.log(`Checking if ${orgRepo} exists on DeepWiki...`);

  try {
    const searchUrl = `https://api.devin.ai/ada/list_public_indexes?search_repo=${encodeURIComponent(orgRepo)}`;
    const response = await fetchWithRetry(searchUrl, {
      headers: {
        accept: "*/*",
        "accept-language": "en,en-US;q=0.9",
      },
      method: "GET",
    });

    if (!response.ok) {
      console.error(`API error: ${response.status} ${response.statusText}`);
      process.exit(1);
    }

    const responseBodyText = await response.text();
    const parsedJson = JSON.parse(responseBodyText);

    if (parsedJson && Array.isArray(parsedJson.indices)) {
      const apiResults = parsedJson.indices;
      const repoExists = apiResults.some(repo => repo.repo_name === orgRepo);

      if (repoExists) {
        console.log(`✅ Repository ${orgRepo} found on DeepWiki`);
        const fs = require('fs');
        fs.appendFileSync(process.env.GITHUB_OUTPUT, `repo_exists=true\n`);
        fs.appendFileSync(process.env.GITHUB_OUTPUT, `org_repo=${orgRepo}\n`);
      } else {
        console.log(`❌ Repository ${orgRepo} not found on DeepWiki`);
        console.log(`Will attempt to crawl and create documentation...`);
        const fs = require('fs');
        fs.appendFileSync(process.env.GITHUB_OUTPUT, `repo_exists=false\n`);
        fs.appendFileSync(process.env.GITHUB_OUTPUT, `org_repo=${orgRepo}\n`);
      }
    } else {
      console.error('Invalid API response format');
      process.exit(1);
    }
  } catch (error) {
    console.error('Error checking repository existence:', error.message);
    process.exit(1);
  }
}

const repoIdentifier = process.argv[2];
const email = process.argv[3];
checkRepoExistsOnDeepWiki(repoIdentifier);
