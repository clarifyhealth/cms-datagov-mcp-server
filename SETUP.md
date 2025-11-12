# CMS Data.gov MCP Server - Quick Setup Guide

Get the CMS Data.gov MCP server running in Claude Desktop in 5 minutes.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 18+** installed ([download here](https://nodejs.org/))
- **Claude Desktop** installed ([download here](https://claude.ai/desktop))
- **Terminal/Command Prompt** access

Verify Node.js installation:
```bash
node --version  # Should show v18.0.0 or higher
npm --version   # Should show 8.0.0 or higher
```

## Step 1: Install Dependencies

Navigate to the project directory and install:

```bash
cd cms-datagov-mcp-server
npm install
```

This installs:
- `@modelcontextprotocol/sdk` - MCP protocol implementation
- `axios` - HTTP client for CMS API
- TypeScript compiler and type definitions

## Step 2: Build the Project

Compile TypeScript to JavaScript:

```bash
npm run build
```

This creates the `build/` directory with compiled JavaScript files.

## Step 3: Validate Installation

Run the validation tests to ensure everything works:

```bash
node test-validation.mjs
```

You should see:
```
✓ CMS Catalog loads successfully
✓ Can search datasets
✓ Can find dataset by ID
✓ API endpoints extract correctly
✓ CSV links work
All tests passed!
```

## Step 4: Link Globally

Make the server available to Claude Desktop:

```bash
npm link
```

This creates a global command `cms-datagov-mcp-server`.

Verify it's linked:
```bash
which cms-datagov-mcp-server  # macOS/Linux
where cms-datagov-mcp-server  # Windows
```

## Step 5: Configure Claude Desktop

### Find Your Configuration File

**macOS:**
```bash
open ~/Library/Application\ Support/Claude/
# Edit: claude_desktop_config.json
```

**Windows:**
```bash
start %APPDATA%\Claude
# Edit: claude_desktop_config.json
```

**Linux:**
```bash
cd ~/.config/Claude/
# Edit: claude_desktop_config.json
```

### Add Server Configuration

If the file doesn't exist, create it. Add or merge this configuration:

```json
{
  "mcpServers": {
    "cms-datagov": {
      "command": "cms-datagov-mcp-server",
      "args": [],
      "env": {}
    }
  }
}
```

**If you already have other MCP servers**, add the `cms-datagov` entry to the existing `mcpServers` object:

```json
{
  "mcpServers": {
    "existing-server": {
      "command": "existing-command"
    },
    "cms-datagov": {
      "command": "cms-datagov-mcp-server",
      "args": [],
      "env": {}
    }
  }
}
```

Save the file.

## Step 6: Restart Claude Desktop

1. Quit Claude Desktop completely (File → Quit or Cmd/Ctrl+Q)
2. Wait a few seconds
3. Start Claude Desktop again

## Step 7: Test in Claude Desktop

In a new conversation with Claude, try:

```
Search CMS datasets for "TEAM"
```

You should see Claude use the `cms_search_datasets` tool and return a list of TEAM-related datasets.

## Verification Checklist

- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`node_modules` exists)
- [ ] Build successful (`build/` directory exists)
- [ ] Validation tests pass
- [ ] Server linked globally
- [ ] Configuration file updated
- [ ] Claude Desktop restarted
- [ ] Test query works in Claude Desktop

## Common Issues & Solutions

### Issue: "command not found: cms-datagov-mcp-server"

**Solution:**
```bash
npm link
# Verify with:
npm list -g @clarify/cms-datagov-mcp-server
```

### Issue: Server doesn't appear in Claude Desktop

**Solutions:**
1. Check configuration file syntax (must be valid JSON)
2. Verify the configuration file location is correct
3. Ensure Claude Desktop was fully restarted
4. Check Claude Desktop logs for errors

### Issue: Build fails with TypeScript errors

**Solution:**
```bash
# Clean and reinstall
rm -rf node_modules build
npm install
npm run build
```

### Issue: Validation tests fail

**Possible causes:**
1. No internet connection (CMS API requires internet)
2. CMS API is temporarily down (rare)
3. Firewall blocking requests to data.cms.gov

**Solution:**
```bash
# Test API directly
curl https://data.cms.gov/data.json
# Should return JSON data
```

### Issue: "Cannot find module" errors

**Solution:**
```bash
npm install
npm run build
```

## Platform-Specific Notes

### macOS

- Use `~/Library/Application Support/Claude/claude_desktop_config.json`
- May need to grant Terminal full disk access for linking

### Windows

- Use `%APPDATA%\Claude\claude_desktop_config.json`
- Use PowerShell or Command Prompt as Administrator for npm link
- Use backslashes in paths: `C:\Users\...\`

### Linux

- Use `~/.config/Claude/claude_desktop_config.json`
- May need sudo for global npm link: `sudo npm link`

## Uninstalling

To remove the server:

```bash
# Unlink from global
npm unlink -g @clarify/cms-datagov-mcp-server

# Remove from Claude Desktop config
# Delete the "cms-datagov" entry from claude_desktop_config.json

# Restart Claude Desktop
```

## Next Steps

Now that the server is running:

1. **Try the examples** - See EXAMPLES.md for healthcare workflows
2. **Explore datasets** - Search for datasets relevant to your work
3. **Test queries** - Practice filtering and sorting data
4. **Download CSVs** - Get CSV links for Athena analysis
5. **Share with team** - Help others set up the server

## Development Mode

If you're modifying the code:

```bash
# Watch mode - auto-rebuild on changes
npm run watch

# In another terminal, restart Claude Desktop after each change
```

## Troubleshooting Tips

1. **Check Node.js version**: Must be 18 or higher
2. **Verify npm link**: Should create symlink in global node_modules
3. **Test JSON syntax**: Use [JSONLint](https://jsonlint.com/) to validate config
4. **Check Claude logs**: Look for MCP server startup messages
5. **Test API access**: Ensure you can reach data.cms.gov

## Getting Help

- **Installation issues**: Check this SETUP.md troubleshooting section
- **Usage questions**: See EXAMPLES.md and README.md
- **CMS API questions**: Contact OEDAUserResearch@cms.hhs.gov
- **MCP protocol**: https://modelcontextprotocol.io/

## Success!

If you can search for datasets in Claude Desktop, you're all set! The server is now ready for healthcare data analysis.

Try these next:
- Search for "provider enrollment"
- Search for "hospital quality"
- Get a CSV link for Athena analysis

Happy analyzing!
