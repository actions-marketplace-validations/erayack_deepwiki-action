# DeepWiki Documentation Crawler

A GitHub Action that automatically crawls and indexes repository documentation on [DeepWiki](https://deepwiki.com), making your project's documentation searchable and accessible.

## 🚀 Features

- **Automatic Crawling**: Triggers on push events to automatically index your documentation
- **Manual Triggers**: Run crawls on-demand with custom repository identifiers
- **Multi-format Support**: Works with GitHub URLs, DeepWiki URLs, or simple `owner/repo` format
- **Concurrent Processing**: Configurable concurrency for efficient crawling
- **Rate Limiting**: Built-in retry logic with exponential backoff
- **HTML Generation**: Creates local HTML documentation files
- **Environment Configuration**: Customizable via repository variables

## 📋 Prerequisites

- A GitHub repository with documentation to crawl
- Optional: Email address for DeepWiki authentication (for manual triggers)

## 🔧 Setup

### Option 1: Use as a Reusable Action (Recommended)

Add this step to any existing workflow or create a new workflow:

```yaml
name: Crawl DeepWiki Documentation

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  crawl-deepwiki:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
        
      - name: Crawl DeepWiki Documentation
        uses: your-username/deepwiki-action@v1
        with:
          repository: ${{ github.repository }}  # Optional: defaults to current repo
          max_concurrency: '3'                  # Optional: default 3
          request_timeout: '30000'              # Optional: default 30000ms
          retry_attempts: '3'                   # Optional: default 3
```

### Option 2: Copy Workflow Template

Create `.github/workflows/crawl-deepwiki.yml` in your repository and copy the workflow configuration from this repository.

### 2. Configure Environment Variables (Optional)

Set these as repository variables in your GitHub repository settings:

| Variable | Default | Description |
|----------|---------|-------------|
| `MAX_CONCURRENCY` | `3` | Maximum concurrent crawl workers |
| `REQUEST_TIMEOUT` | `30000` | Request timeout in milliseconds |
| `RETRY_ATTEMPTS` | `3` | Number of retry attempts for failed requests |

### 3. Set Up Environment (Optional)

If you want to use GitHub Environments for additional security:

1. Go to Settings → Environments in your repository
2. Create an environment named `deepwiki`
3. Configure any additional protection rules if needed

## 🎯 Usage

### Action Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `repository` | Repository identifier (owner/repo, GitHub URL, or DeepWiki URL) | No | `${{ github.repository }}` |
| `max_concurrency` | Maximum concurrent crawl workers | No | `3` |
| `request_timeout` | Request timeout in milliseconds | No | `30000` |
| `retry_attempts` | Number of retry attempts for failed requests | No | `3` |

### Action Outputs

| Output | Description |
|--------|-------------|
| `repo_exists` | Whether the repository already exists on DeepWiki (`true`/`false`) |
| `org_repo` | Extracted org/repo identifier (e.g., `owner/repo`) |
| `deepwiki_url` | The DeepWiki URL for the repository |

### Using Outputs

```yaml
- name: Crawl DeepWiki Documentation
  id: deepwiki
  uses: your-username/deepwiki-action@v1

- name: Check results
  run: |
    echo "Repository exists: ${{ steps.deepwiki.outputs.repo_exists }}"
    echo "DeepWiki URL: ${{ steps.deepwiki.outputs.deepwiki_url }}"
```

### Automatic Triggering

The workflow automatically runs when:

- You push to `main` or `develop` branches
- Changes are made to:
  - `.github/workflows/crawl-deepwiki.yml`
  - `scripts/**`
  - `docs/**`

### Manual Triggering

1. Go to the **Actions** tab in your repository
2. Select **Crawl DeepWiki Documentation**
3. Click **Run workflow**
4. Fill in the parameters:
   - **Repository identifier**: `owner/repo`, GitHub URL, or DeepWiki URL (optional - defaults to current repo)
   - **Email address**: Your email for authentication (required for manual runs)


## 📁 Project Structure

```
deepwiki-action/
├── .github/
│   └── workflows/
│       └── crawl-deepwiki.yml    # Main workflow file
├── scripts/
│   ├── check-deepwiki.js         # Repository existence checker
│   └── crawl-deepwiki.js         # Main crawler script
└── README.md                     # This file
```

## 🔍 How It Works

1. **Repository Validation**: Validates the repository identifier format
2. **Existence Check**: Checks if the repository already exists on DeepWiki
3. **Crawling**: If not indexed, crawls the DeepWiki pages for the repository
4. **Content Extraction**: Extracts documentation content using CSS selectors
5. **File Generation**: Creates both markdown and HTML versions of the documentation
6. **Results Summary**: Provides detailed feedback on the crawling process

## 📊 Output Files

When successful, the crawler generates:

- `deepwiki-content.md`: Raw markdown content
- `index.html`: Formatted HTML documentation with styling

## 🛠️ Scripts

### `scripts/check-deepwiki.js`

Checks if a repository already exists on DeepWiki by querying the DeepWiki API.

**Usage**: `node scripts/check-deepwiki.js <repo-identifier> <email>`

### `scripts/crawl-deepwiki.js`

Main crawler that visits DeepWiki pages and extracts documentation content.

**Usage**: `node scripts/crawl-deepwiki.js <repo-identifier> <email>`

**Features**:
- Concurrent crawling with worker pool
- Memory-efficient streaming
- Progress tracking
- Custom Queue implementation for better performance
- Retry logic with exponential backoff

## ⚙️ Configuration

### Environment Variables

The crawler respects these environment variables:

```bash
MAX_CONCURRENCY=3          # Number of concurrent crawl workers
REQUEST_TIMEOUT=30000       # HTTP request timeout (ms)
RETRY_ATTEMPTS=3           # Number of retry attempts
USER_AGENT=DeepWiki-Crawler/1.0  # User agent string
```

### Workflow Triggers

You can customize when the workflow runs by modifying the `on` section:

```yaml
on:
  push:
    branches: [main, develop, your-branch]
    paths: ['.github/workflows/crawl-deepwiki.yml', 'scripts/**', 'docs/**', 'your-docs/**']
  workflow_dispatch:
    # Manual trigger configuration
```

## 🔒 Security

- Input validation prevents command injection
- Repository identifiers are sanitized using regex patterns
- Email validation ensures proper format
- Parameterized script execution prevents shell injection

## 🐛 Troubleshooting

### Common Issues

**"Repository not found on DeepWiki"**
- This is normal for new repositories
- The crawler will attempt to initiate indexing
- Check back later as indexing takes time

**"Invalid repository identifier format"**
- Ensure format is `owner/repo` or a valid GitHub/DeepWiki URL
- Check for special characters or typos

**"No content extracted immediately"**
- This is normal - DeepWiki indexing is asynchronous
- The repository will be indexed eventually
- Check the DeepWiki URL periodically

### Logs and Debugging

The workflow provides detailed logging:
- Repository validation steps
- Crawling progress (every 10 pages)
- Success/failure statistics
- Generated file information

## 📦 Publishing to Marketplace

To publish this action to the GitHub Actions Marketplace:

1. **Create a Release Tag**:
   ```bash
   git tag -a v1.0.0 -m "Release v1.0.0"
   git push origin v1.0.0
   ```

2. **Create Major Version Tag**:
   ```bash
   git tag -a v1 -m "Release v1"
   git push origin v1
   ```

3. **Make Repository Public**: The repository must be public for marketplace listing

4. **GitHub will automatically index** the action for marketplace discovery

### Version Management

- Use semantic versioning (v1.0.0, v1.1.0, v2.0.0)
- Maintain major version tags (v1, v2) pointing to latest minor versions
- Users can reference: `uses: owner/deepwiki-action@v1` for latest v1.x.x

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test the workflow
5. Submit a pull request

## 📝 License

This project is open source. Please check the LICENSE file for details.

## 🔗 Links

- [DeepWiki](https://deepwiki.com) - The documentation platform
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

## 💡 Tips

- For large repositories, consider increasing `MAX_CONCURRENCY` (but be mindful of rate limits)
- Use the manual trigger to test with different repositories
- Monitor the generated `deepwiki-content.md` size to ensure content is being extracted
- The HTML output includes direct links to the live DeepWiki documentation
