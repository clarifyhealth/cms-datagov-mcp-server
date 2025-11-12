# Windows 11 Installation Guide

## Overview

There are two ways to install the CMS Data.gov MCP server on Windows 11:

1. **Tarball Method** (Recommended) - Works like `npm install -g`
2. **Source Method** - Install from source files

---

## ✅ Method 1: Tarball Installation (Recommended)

This is the closest to your familiar `npm install -g @package/name` workflow.

### Step 1: Get the Tarball

**File to copy to Windows:**
```
clarify-cms-datagov-mcp-server-1.0.0.tgz  (27 KB)
```

This single file contains everything you need.

### Step 2: Install on Windows

Open PowerShell or Command Prompt and run:

```powershell
# Install globally from the tarball
npm install -g C:\path\to\clarify-cms-datagov-mcp-server-1.0.0.tgz
```

**Example:**
```powershell
# If you placed it in Downloads
npm install -g C:\Users\YourName\Downloads\clarify-cms-datagov-mcp-server-1.0.0.tgz
```

That's it! The command `cms-datagov-mcp-server` will be globally available.

### Step 3: Verify Installation

```powershell
# Check it's installed
where cms-datagov-mcp-server

# Should show something like:
# C:\Users\YourName\AppData\Roaming\npm\cms-datagov-mcp-server.cmd
```

### Step 4: Configure Claude Desktop

Edit: `%APPDATA%\Claude\claude_desktop_config.json`

Add:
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

### Step 5: Test

Restart Claude Desktop and try:
```
Search CMS datasets for "TEAM"
```

---

## Method 2: Source Installation

If you prefer to install from source files.

### Step 1: Copy These Files/Folders to Windows

**Minimum required files:**
```
cms-datagov-mcp-server/
├── src/
│   └── index.ts
├── package.json
├── tsconfig.json
└── .gitignore (optional)
```

**Recommended (includes documentation):**
Copy the entire `cms-datagov-mcp-server` directory.

### Step 2: Install Dependencies

Open PowerShell in the project directory:

```powershell
cd C:\path\to\cms-datagov-mcp-server
npm install
```

### Step 3: Build the Project

```powershell
npm run build
```

This creates the `build/` directory with compiled JavaScript.

### Step 4: Link Globally

```powershell
npm link
```

If you get permission errors, run PowerShell as Administrator.

### Step 5: Verify Installation

```powershell
where cms-datagov-mcp-server
```

### Step 6: Configure Claude Desktop

Same as Method 1 - edit `%APPDATA%\Claude\claude_desktop_config.json`

---

## Comparison

| Method | Pros | Cons |
|--------|------|------|
| **Tarball** | • Single file (27 KB)<br>• Just like npm install<br>• Pre-built, ready to use | • Can't edit source easily |
| **Source** | • Can modify code<br>• See all documentation<br>• Can rebuild after changes | • More files to copy<br>• Need to build<br>• Larger size (~1 MB) |

---

## Prerequisites

Before installing on Windows:

### 1. Node.js 18+

Check version:
```powershell
node --version
```

If you need to install/upgrade:
- Download from https://nodejs.org/ (LTS version)
- Minimum: Node.js 18
- Recommended: Node.js 20 or 22

### 2. npm

Should come with Node.js:
```powershell
npm --version
```

---

## Windows-Specific Notes

### Finding the Configuration File

The Claude Desktop config file location:
```
%APPDATA%\Claude\claude_desktop_config.json
```

To open it quickly:
```powershell
# Open the directory
explorer %APPDATA%\Claude

# Edit with notepad
notepad %APPDATA%\Claude\claude_desktop_config.json
```

### PowerShell vs Command Prompt

Both work, but PowerShell is recommended:
- Use `where` instead of `which`
- Use `\` for paths (not `/`)
- Administrator rights may be needed for `npm link`

### Running PowerShell as Administrator

1. Right-click Start button
2. Select "Windows Terminal (Admin)" or "PowerShell (Admin)"
3. Run `npm link` in your project directory

### Path Issues

If `cms-datagov-mcp-server` isn't found after install:

1. Check npm global prefix:
   ```powershell
   npm config get prefix
   ```

2. Ensure this path is in your PATH environment variable:
   ```
   C:\Users\YourName\AppData\Roaming\npm
   ```

3. Restart PowerShell/Terminal after installation

---

## Troubleshooting

### Issue: "Cannot find module"

**Solution:**
```powershell
cd C:\path\to\cms-datagov-mcp-server
npm install
npm run build
```

### Issue: Permission Denied

**Solution:**
Run PowerShell as Administrator and try again.

### Issue: Node version too old

**Solution:**
1. Download Node.js 18+ from https://nodejs.org/
2. Install it
3. Restart PowerShell
4. Try again

### Issue: Server not appearing in Claude Desktop

**Solutions:**
1. Check config file syntax (must be valid JSON)
2. Use full path in config:
   ```json
   {
     "mcpServers": {
       "cms-datagov": {
         "command": "C:\\Users\\YourName\\AppData\\Roaming\\npm\\cms-datagov-mcp-server.cmd",
         "args": [],
         "env": {}
       }
     }
   }
   ```
3. Restart Claude Desktop completely
4. Check Claude Desktop logs

### Testing the Command

```powershell
# Should start the server (waits for input)
cms-datagov-mcp-server

# Press Ctrl+C to exit
```

---

## After Installation

### Validate It Works

```powershell
# Check command exists
where cms-datagov-mcp-server

# Run validation tests (if installed from source)
node test-validation.mjs
```

### Configure Claude Desktop

1. Create/edit: `%APPDATA%\Claude\claude_desktop_config.json`
2. Add the configuration (see above)
3. Restart Claude Desktop
4. Test with: "Search CMS datasets for TEAM"

### Available Tools

Once configured, Claude can:
- Search 147+ CMS datasets
- Query healthcare data
- Get CSV links for Athena
- Access provider, hospital, and quality data

---

## Quick Reference

**Single file needed (Tarball method):**
```
clarify-cms-datagov-mcp-server-1.0.0.tgz
```

**Install command:**
```powershell
npm install -g C:\path\to\clarify-cms-datagov-mcp-server-1.0.0.tgz
```

**Config location:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

**Config content:**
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

---

## Publishing to npm (Future)

If you want to publish this to npm for easier distribution:

```powershell
# Login to npm
npm login

# Publish (must be unique name)
npm publish --access public
```

Then anyone can install with:
```powershell
npm install -g @clarify/cms-datagov-mcp-server
```

---

## Support

- **Documentation:** See README.md in the package
- **Examples:** See EXAMPLES.md for healthcare workflows
- **CMS API:** Contact OEDAUserResearch@cms.hhs.gov

---

## Summary

**Easiest way for Windows:**

1. Copy `clarify-cms-datagov-mcp-server-1.0.0.tgz` to Windows
2. Run: `npm install -g path\to\clarify-cms-datagov-mcp-server-1.0.0.tgz`
3. Add config to Claude Desktop
4. Restart Claude Desktop
5. Start using CMS data!
