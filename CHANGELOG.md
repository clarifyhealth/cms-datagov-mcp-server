# Changelog

All notable changes to the CMS Data.gov MCP Server will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.4] - 2025-11-04

### Fixed
- **CRITICAL:** Fixed `cms_query_dataset` filter parameter not working
  - Was passing `filter=[field]=value` as a single parameter (CMS API rejected with 400)
  - Now correctly parses `[field]=value` format to `filter[field]=value` parameter
  - Filter queries now work as documented
  - Tested with multiple filter types (state codes, numeric flags, multi-value strings)

### Technical Details
- Added filter parsing regex in `handleQueryDataset()` at src/index.ts:590
- Converts user input `[aco_service_area]=KY` to axios param `filter[aco_service_area]=KY`
- CMS API expects bracket notation in parameter name, not parameter value
- Fallback handling for non-standard filter formats (future compatibility)

### Testing
- All 12 validation tests pass
- Filter test: `[aco_service_area]=KY` returns 2 results ✅
- Works with string values, numeric strings, and multi-value fields
- CMS API supports multiple filters (may add in future version)

### Examples
```javascript
// Query Kentucky ACOs only
cms_query_dataset({
  dataset_id: "9767cb68-8ea9-4f0b-8179-9431abc89f11",
  filter: "[aco_service_area]=KY",
  size: 10
})

// Query ACOs in basic track
cms_query_dataset({
  dataset_id: "9767cb68-8ea9-4f0b-8179-9431abc89f11",
  filter: "[basic_track]=1",
  size: 10
})
```

### Upgrade Notes
- **If you're on v1.0.3 or earlier:** Upgrade to enable filter functionality
- Drop-in replacement - no configuration changes needed
- Filter syntax remains `[field]=value` (no changes for users)

## [1.0.3] - 2025-11-04

### Fixed
- **CRITICAL:** Fixed `cms_get_dataset_stats` tool to use correct CMS API endpoint
  - Was calling `/dataset/{uuid}` (non-existent metadata endpoint that returns 404)
  - Now correctly calls `/dataset/{uuid}/data/stats` (actual stats endpoint)
  - Returns actual total_rows count from CMS API (not "not available" message)
  - Extracts column names and types from sample data
  - Tool now works as expected and documented

### Technical Details
- Changed endpoint from `/dataset/{uuid}` to `/dataset/{uuid}/data/stats`
- Stats endpoint returns `{"total_rows": N, "found_rows": N}` format
- Column info extracted from sample query `/dataset/{uuid}/data?size=1`
- Column types inferred from JavaScript `typeof` on sample values

### Testing
- All 12 validation tests pass
- Tested with dataset 9767cb68-8ea9-4f0b-8179-9431abc89f11 (ACO Participants)
- Returns 15,192 rows and 30 columns correctly
- Proper error handling for datasets without API access

### Upgrade Notes
- **If you're on v1.0.2:** Upgrade to fix non-working stats tool
- **If you're on v1.0.1:** Skip v1.0.2, upgrade directly to v1.0.3
- Drop-in replacement - no configuration changes needed

## [1.0.2] - 2025-11-04

### Known Issues (Fixed in v1.0.3)
- ❌ `cms_get_dataset_stats` still returns "Tool execution failed"
- **Root cause:** Using wrong API endpoint (fixed in v1.0.3)
- **DO NOT USE v1.0.2 - upgrade to v1.0.3**

### Fixed
- **CRITICAL:** Fixed `cms_get_csv_link` tool failure (regression from v1.0.1)
  - Tool was comparing full URLs to UUIDs directly without extraction
  - Now properly extracts and compares UUIDs in `getDatasetById()` method
  - CSV downloads for Athena workflow now working again
- **PARTIAL:** Attempted fix for `cms_get_dataset_stats` tool (incomplete - see v1.0.3)
  - Added UUID extraction before making CMS API calls
  - However, was still calling wrong endpoint (non-existent `/dataset/{uuid}`)
  - Fixed properly in v1.0.3 to use correct `/dataset/{uuid}/data/stats` endpoint
- **Consistency:** Updated `cms_query_dataset` to also extract UUIDs for API calls
  - Ensures consistent handling across all tools
  - Makes tool more robust when accepting full URLs

### Technical Details
- Bug was in `getDatasetById()` at line 530 (v1.0.1)
- Changed from direct comparison `d.identifier === datasetId`
- To UUID extraction comparison: `extractDatasetId(d.identifier) === extractDatasetId(datasetId)`
- All tools now consistently extract UUIDs before use

### Testing
- All 12 validation tests pass
- Both UUID and full URL inputs now work correctly
- No breaking changes to v1.0.1 features (multi-word search, relevance ranking)

### Upgrade Notes
- **If you're on v1.0.1:** Upgrade immediately to fix broken tools
- **If you're on v1.0.0:** Upgrade to get v1.0.1 features + bug fixes
- Drop-in replacement - no configuration changes needed

## [1.0.1] - 2025-11-04

### Known Issues (Fixed in v1.0.2)
- ❌ `cms_get_csv_link` returns "Tool execution failed"
- ❌ `cms_get_dataset_stats` returns "Tool execution failed"
- **DO NOT USE v1.0.1 - upgrade to v1.0.2**

### Added
- **Multi-word keyword search**: Search now finds ANY word in your query, not just exact phrases
  - Example: "TEAM episode" now finds datasets with either "TEAM" OR "episode"
  - Previous behavior required exact phrase match
- **UUID extraction**: Search results now include both the clean UUID and full URL
  - `uuid` field: Clean UUID like `9767cb68-8ea9-4f0b-8179-9431abc89f11`
  - `id` field: Full API URL (for compatibility)
  - Makes it easier to use dataset IDs in subsequent queries
- **Relevance ranking**: Search results are now sorted by relevance
  - Title matches score highest (3 points, +2 for exact match)
  - Keyword matches score medium (2 points)
  - Description matches score lowest (1 point)
  - Most relevant datasets appear first
  - `relevance_score` field shows match quality

### Changed
- Search algorithm improved for better discovery
  - Splits multi-word queries automatically
  - Searches across title, description, AND keywords
  - No longer requires exact phrase matches
- Search results format enhanced
  - Added `uuid` field for clean dataset IDs
  - Added `relevance_score` field (when searching with keywords)
  - Maintained backward compatibility with `id` field

### Technical Details
- Added `extractDatasetId()` helper method to parse UUIDs from CMS URLs
- Added `calculateRelevance()` method for scoring matches
- Updated `handleSearchDatasets()` with improved filtering and sorting
- All changes backward compatible - existing queries still work

### Examples

**Before v1.0.1:**
```
Search: "TEAM episode"
Result: 0 datasets (exact phrase not found)
```

**After v1.0.1:**
```
Search: "TEAM episode"
Result: Multiple datasets (finds "TEAM" OR "episode")
Results sorted by relevance (TEAM in title ranks highest)
Each result includes both uuid and id fields
```

## [1.0.0] - 2025-11-04

### Initial Release
- Five core tools for CMS data access:
  - `cms_search_datasets` - Search by keyword or theme
  - `cms_get_dataset` - Get detailed metadata
  - `cms_query_dataset` - Query data with filters (up to 5000 rows)
  - `cms_get_dataset_stats` - Get statistics
  - `cms_get_csv_link` - Get CSV download URLs
- Resource templates for direct dataset access
- Catalog caching (1 hour) for performance
- Comprehensive error handling
- Full documentation suite
- Validation test suite
- Windows and Linux support
- Claude Desktop integration
- Access to 147+ CMS healthcare datasets

---

## Upgrade Guide

### From 1.0.0 to 1.0.1

**No breaking changes!** All existing queries work as before.

**New features you can use:**

1. **Multi-word searches now work better:**
   ```
   # Now finds results with "TEAM" OR "episode"
   Search CMS datasets for "TEAM episode"
   ```

2. **Use the clean UUID field:**
   ```
   # Easier to copy/paste
   Query dataset [uuid from search results]

   # Instead of long URL
   Query dataset http://data.cms.gov/data-api/v1/dataset/...
   ```

3. **Trust the relevance ranking:**
   - Top results are most relevant to your query
   - Look for high `relevance_score` values

**Installation:**

Update existing installation:
```bash
npm install -g clarify-cms-datagov-mcp-server-1.0.1.tgz
```

Or if installed from source:
```bash
git pull
npm install
npm run build
```

Then restart Claude Desktop.

---

## Migration Notes

### Search Behavior Change

The search behavior is improved but different:

**v1.0.0:**
- "TEAM episode" → searches for exact phrase
- Must match "TEAM episode" exactly in title/description/keywords

**v1.0.1:**
- "TEAM episode" → searches for "TEAM" OR "episode"
- Finds datasets with either word
- Results ranked by how many words match and where they appear

**Impact:** You may see MORE results now, but they're ranked by relevance.

### Result Format Addition

**v1.0.0 results:**
```json
{
  "id": "http://data.cms.gov/data-api/v1/dataset/UUID/data-viewer",
  "title": "Dataset Name",
  ...
}
```

**v1.0.1 results:**
```json
{
  "uuid": "UUID-only-here",
  "id": "http://data.cms.gov/data-api/v1/dataset/UUID/data-viewer",
  "title": "Dataset Name",
  "relevance_score": 5,
  ...
}
```

**Impact:** New fields added, all old fields still present. No code changes needed.

---

## Future Roadmap

Considering for future versions:

- **v1.1.0**: Additional filter operators (>, <, >=, <=, NOT)
- **v1.2.0**: Date range filtering
- **v1.3.0**: Advanced query builder
- **v2.0.0**: Dataset favorites/bookmarks, query history

Feedback welcome!

---

## Support

- **Documentation**: See README.md
- **Examples**: See EXAMPLES.md
- **Testing**: See TESTING_GUIDE.md
- **Windows**: See WINDOWS_INSTALL.md
- **Issues**: Report via your team channels
