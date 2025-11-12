# CMS MCP Server - Testing Guide

Based on initial feedback from Claude Desktop testing.

## ✅ Confirmed Working

- Server connection
- Search functionality
- Dataset discovery
- Metadata retrieval

## 🧪 Recommended Test Sequence

### Test 1: Search Improvements

Try these search variations:

```
Search CMS datasets for "TEAM"
```
(Single word instead of phrase)

```
Search CMS datasets for "joint replacement"
```

```
Search CMS datasets with theme "Medicare"
```

```
Search CMS datasets for "ACO"
```

### Test 2: Get Dataset Details

After a search, pick a dataset and get its details:

```
Get details for dataset [copy the ID from search results]
```

**Expected results:**
- Full metadata
- API endpoint URL
- CSV download URL
- Column information
- Last updated date

### Test 3: Query Actual Data

Try querying a small amount of data:

```
Query dataset [ID] with size=5
```

This should return 5 rows of actual data from the dataset.

For the Joint Replacement dataset:
```
Query dataset [Joint Replacement ID] with size=10
```

### Test 4: Get Statistics

```
Get statistics for dataset [ID]
```

Should return:
- Column names and types
- Dataset metadata
- Last modified date

### Test 5: Get CSV Link

```
Get CSV link for dataset [ID]
```

Should return:
- Direct CSV download URL
- Usage instructions for Athena

### Test 6: Filtered Queries

Try a query with filters:

```
Query dataset [ID] where [FIELD]=value, return 10 rows
```

Example (once you have a dataset with known fields):
```
Query dataset [ACO ID] where state=CA, return 20 rows
```

## 🔍 Known Issues to Watch For

### Issue 1: Multi-Word Searches

**Current Behavior:**
- "TEAM episode" searches for the exact phrase
- Might miss datasets with "TEAM" and "Episode" separated

**Workaround:**
- Use single keywords: "TEAM" or "episode"
- Try variations: "joint replacement" vs "replacement"

**Status:** Can be improved in next version

### Issue 2: Dataset ID Format

**Observation:** Dataset IDs might be showing as full URLs instead of UUIDs

**What to check:**
- When you get search results, what does the ID look like?
- Is it a UUID like: `9887a515-7552-4693-bf58-735c77af46d7`
- Or a URL like: `https://data.cms.gov/dataset/...`

**Please report:** Share an example ID from your search results

### Issue 3: Filter Syntax

**CMS API filter format:**
```
[field_name]=value
```

Example filters:
```
[state]=CA
[year]=2024
[organization_name]=Kaiser
```

Multiple values:
```
[state]=CA,NY,TX
```

## 📊 Test Cases by Use Case

### Healthcare Analytics

```
1. Search: "ACO performance"
2. Get details for top result
3. Query with size=10
4. Get CSV link for Athena analysis
```

### LEJR Analysis

```
1. Search: "joint replacement"
2. Find "Comprehensive Care for Joint Replacement Model"
3. Get dataset details
4. Query sample data
5. Get CSV for full analysis
```

### Provider Data

```
1. Search: "provider enrollment"
2. Get dataset ID
3. Query where NPI=[specific NPI]
4. Verify provider details
```

### Quality Metrics

```
1. Search: "hospital quality"
2. Get dataset details
3. Query where state=CA, return 50 rows
4. Review quality scores
```

## 🐛 Bug Reporting Format

If you find issues, please report with:

**Issue:**
[What went wrong]

**Steps to Reproduce:**
1. [Command/query used]
2. [Expected result]
3. [Actual result]

**Dataset Info:**
- Dataset ID: [if applicable]
- Search term: [what you searched for]

**Error Message:**
[If any error was shown]

## 💡 Tips for Best Results

### Search Tips

1. **Start broad, then narrow:**
   - First: "Medicare"
   - Then: "Medicare ACO"
   - Finally: "ACO REACH"

2. **Use official terms:**
   - "TEAM" not "episode data"
   - "ACO" not "accountable care"
   - "FQHC" not "community health"

3. **Try theme filtering:**
   ```
   Search CMS datasets with theme "Hospital"
   ```

### Query Tips

1. **Start small:**
   - Use `size=5` or `size=10` first
   - Verify data structure
   - Then increase if needed

2. **Check columns first:**
   ```
   Get statistics for dataset [ID]
   ```
   This shows available columns for filtering

3. **Use proper field names:**
   - Field names are case-sensitive in filters
   - Use exact column names from statistics

### CSV Download Tips

1. **For large datasets:**
   - Always use CSV download
   - Don't try to query 5000+ rows via API

2. **For Athena:**
   - Get CSV link
   - Download to S3
   - Create EXTERNAL TABLE
   - Run SQL queries

## 🎯 Success Criteria

You should be able to:

- ✅ Search and find relevant datasets
- ✅ Get complete dataset metadata
- ✅ Query sample data (10-100 rows)
- ✅ Get statistics about datasets
- ✅ Obtain CSV links for large datasets
- ✅ Filter queries by field values
- ✅ Access LEJR/TEAM/ACO data

## 📝 Next Steps

After completing these tests:

1. **Document your workflows:**
   - Which datasets are most useful?
   - Common query patterns?
   - Typical filter combinations?

2. **Report findings:**
   - What works well?
   - What's confusing?
   - What's missing?

3. **Request improvements:**
   - Better search?
   - More filters?
   - Different output formats?

## 🔧 Potential Improvements

Based on feedback, we can add:

1. **Better search:**
   - Multi-word OR logic
   - Fuzzy matching
   - Ranking by relevance

2. **Enhanced filters:**
   - Date range filters
   - Numeric comparisons (>, <, >=, <=)
   - Multiple condition AND/OR

3. **Better output:**
   - Formatted tables
   - Summary statistics
   - Data previews

4. **New features:**
   - Dataset favorites/bookmarks
   - Query history
   - Export to different formats

## 📚 Documentation

For more information:
- **README.md** - Complete API reference
- **EXAMPLES.md** - Real-world workflows
- **PROJECT_SUMMARY.md** - Architecture details

## Need Help?

- Check EXAMPLES.md for similar use cases
- Review error messages carefully
- Test with smaller datasets first
- Report issues with full context
