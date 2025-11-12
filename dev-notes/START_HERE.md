# 🚀 START HERE - CMS Data.gov MCP Server

## Quick Links

**📖 Documentation (Read First)**
- [CONVERSATION_SUMMARY.md](./CONVERSATION_SUMMARY.md) - Complete overview of what was built
- [FILE_MANIFEST.txt](./FILE_MANIFEST.txt) - List of all files and their purposes
- [cms-datagov-mcp-server/SETUP.md](./cms-datagov-mcp-server/SETUP.md) - 5-minute installation guide

**💻 The Code**
- [cms-datagov-mcp-server/](./cms-datagov-mcp-server/) - Main project folder
- [cms-datagov-mcp-server/src/index.ts](./cms-datagov-mcp-server/src/index.ts) - Server implementation

**📚 Full Documentation**
- [cms-datagov-mcp-server/README.md](./cms-datagov-mcp-server/README.md) - Complete reference
- [cms-datagov-mcp-server/EXAMPLES.md](./cms-datagov-mcp-server/EXAMPLES.md) - Healthcare workflows
- [cms-datagov-mcp-server/TESTING_CHECKLIST.md](./cms-datagov-mcp-server/TESTING_CHECKLIST.md) - Testing guide

---

## What Is This?

A **Model Context Protocol (MCP) server** that lets Claude (or other MCP clients) search and query CMS healthcare datasets directly. Built specifically for Clarify Health's healthcare analytics workflows.

## What Does It Do?

**5 Main Tools:**
1. `cms_search_datasets` - Find CMS datasets by keyword
2. `cms_get_dataset` - Get dataset details and URLs
3. `cms_query_dataset` - Query data with filters
4. `cms_get_dataset_stats` - Get row counts
5. `cms_get_csv_link` - Get CSV for Athena

**Perfect For:**
- Finding TEAM episode data
- Provider enrollment lookups
- Hospital quality metrics
- Downloading CSVs for Athena analysis

---

## Quick Start (5 Minutes)

### 1. Open in Claude Code
```bash
# Navigate to the project
cd cms-datagov-mcp-server
```

### 2. Install & Build
```bash
npm install
npm run build
npm link
```

### 3. Test It Works
```bash
node test-validation.mjs
```

### 4. Configure Claude Desktop
Edit: `~/Library/Application Support/Claude/claude_desktop_config.json`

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

### 5. Restart Claude Desktop & Test
```
Search CMS datasets for "TEAM episode"
```

---

## File Structure

```
📁 outputs/
├── 📄 START_HERE.md (this file)
├── 📄 CONVERSATION_SUMMARY.md (full context)
├── 📄 FILE_MANIFEST.txt (file listing)
└── 📁 cms-datagov-mcp-server/
    ├── 📁 src/
    │   └── index.ts (main server code)
    ├── 📄 package.json
    ├── 📄 tsconfig.json
    ├── 📄 README.md
    ├── 📄 SETUP.md
    ├── 📄 EXAMPLES.md
    ├── 📄 PROJECT_SUMMARY.md
    ├── 📄 TESTING_CHECKLIST.md
    ├── 📄 test-validation.mjs
    ├── 📄 LICENSE
    └── 📄 .gitignore
```

---

## Why This Was Built

**Problem:** Generic data.gov MCP server uses CKAN API (catalog.data.gov). CMS data at data.cms.gov uses a different API structure.

**Solution:** Built dedicated CMS MCP server with:
- CMS-specific API integration
- Healthcare dataset discovery
- Query tools for simple analysis
- CSV links for Athena integration

---

## What Makes This Different?

| Feature | Generic Data.gov | CMS MCP Server |
|---------|-----------------|----------------|
| API | CKAN | CMS REST |
| Healthcare Data | ❌ | ✅ |
| TEAM Data | ❌ | ✅ |
| Provider Data | ❌ | ✅ |
| Athena Integration | ⚠️ | ✅ |

---

## Common Use Cases

### 1. Find TEAM Episode Data
```
"Search CMS datasets for TEAM"
→ Get dataset ID
→ "Get details for dataset [ID]"
→ "Get CSV link for dataset [ID]"
→ Download and load into Athena
```

### 2. Provider Lookup
```
"Search CMS datasets for provider enrollment"
→ "Query dataset [ID] where NPI=1234567890"
→ Get provider details instantly
```

### 3. Quality Metrics
```
"Search CMS datasets for hospital quality"
→ "Query dataset [ID] where STATE=CA"
→ Get California hospital scores
```

---

## Integration with Your Workflow

### LEJR Analysis Template
1. **Discovery:** Use MCP to find competitor provider data
2. **Validation:** Quick queries to check data quality
3. **Analysis:** Download CSV → Athena EXTERNAL TABLE
4. **Cross-Reference:** Join with your existing Athena tables

### When to Use MCP vs Athena
**MCP:** Dataset discovery, quick lookups, validation, CSV links
**Athena:** Large datasets, complex joins, aggregations, repeated analysis

---

## Next Steps

### Immediate
1. ✅ Read CONVERSATION_SUMMARY.md
2. ✅ Read SETUP.md in cms-datagov-mcp-server/
3. ✅ Install and build
4. ✅ Test with validation script
5. ✅ Configure Claude Desktop

### Short Term
1. Try example workflows from EXAMPLES.md
2. Search for datasets you use frequently
3. Download CSVs for Athena
4. Share with team members

### Ongoing
1. Document useful datasets
2. Create workflow templates
3. Integrate with existing analyses
4. Provide feedback for improvements

---

## Need Help?

**Installation Issues:** See SETUP.md troubleshooting section
**CMS API Questions:** OEDAUserResearch@cms.hhs.gov
**Usage Examples:** See EXAMPLES.md
**Full Reference:** See README.md

---

## Status

✅ **Code Complete**
✅ **Tested & Validated**  
✅ **Documented**
✅ **Ready for Use**

---

## Summary

You have a complete, production-ready MCP server for CMS healthcare data. It's optimized for your LEJR analysis workflow and integrates with your existing Athena infrastructure.

**Start with:** CONVERSATION_SUMMARY.md to understand what was built and why.

**Then:** Follow SETUP.md to get it running in 5 minutes.

**Finally:** Explore EXAMPLES.md to see real healthcare workflows.

---

**Questions?** Everything is documented. Start reading and start using! 🎉
