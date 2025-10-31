/**
 * Table Scraper Bookmarklet
 * 
 * A JavaScript bookmarklet that runs in the browser to scrape table data
 * and download it as a CSV file. Simply drag this script to your bookmarks
 * bar or copy the minified version as a bookmark.
 * 
 * Usage:
 * 1. Navigate to a page with tables
 * 2. Click the bookmarklet or run this script
 * 3. Select which tables to scrape
 * 4. Download the CSV file
 */

(function () {
    'use strict';

    // Check if the scraper is already running
    if (window.tableScraperRunning) {
        console.log('Table scraper is already running');
        return;
    }
    window.tableScraperRunning = true;

    // Create the main scraper object
    const TableScraper = {
        tables: [],
        selectedTables: [],

        // Initialize the scraper
        init: function () {
            this.findTables();
            this.createUI();
        },

        // Find all tables on the page
        findTables: function () {
            this.tables = Array.from(document.querySelectorAll('table'));
            console.log(`Found ${this.tables.length} tables on the page`);
        },

        // Extract data from a table
        extractTableData: function (table, includeHeaders = true) {
            const rows = Array.from(table.querySelectorAll('tr'));
            if (rows.length === 0) return [];

            const data = [];
            let headers = [];

            // Extract headers from first row
            if (includeHeaders && rows.length > 0) {
                const headerRow = rows[0];
                const headerCells = Array.from(headerRow.querySelectorAll('th, td'));
                headers = headerCells.map((cell, index) =>
                    cell.textContent.trim() || `Column_${index + 1}`
                );
            }

            // Extract data rows
            const dataRows = includeHeaders ? rows.slice(1) : rows;

            dataRows.forEach((row, rowIndex) => {
                const cells = Array.from(row.querySelectorAll('td, th'));
                if (cells.length === 0) return;

                const rowData = {};
                cells.forEach((cell, cellIndex) => {
                    const columnName = headers[cellIndex] || `Column_${cellIndex + 1}`;
                    rowData[columnName] = cell.textContent.trim();
                });

                if (Object.keys(rowData).length > 0) {
                    data.push(rowData);
                }
            });

            return data;
        },

        // Convert data to CSV format
        dataToCSV: function (data) {
            if (data.length === 0) return '';

            // Get all unique column names
            const allColumns = new Set();
            data.forEach(row => {
                Object.keys(row).forEach(key => allColumns.add(key));
            });

            const columns = Array.from(allColumns);

            // Create CSV header
            const csvHeader = columns.map(col => `"${col.replace(/"/g, '""')}"`).join(',');

            // Create CSV rows
            const csvRows = data.map(row => {
                return columns.map(col => {
                    const value = row[col] || '';
                    return `"${value.toString().replace(/"/g, '""')}"`;
                }).join(',');
            });

            return [csvHeader, ...csvRows].join('\n');
        },

        // Download CSV file
        downloadCSV: function (csvContent, filename) {
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');

            if (link.download !== undefined) {
                const url = URL.createObjectURL(blob);
                link.setAttribute('href', url);
                link.setAttribute('download', filename);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            } else {
                // Fallback for older browsers
                window.open('data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent));
            }
        },

        // Create the UI
        createUI: function () {
            // Remove existing UI if present
            const existingUI = document.getElementById('table-scraper-ui');
            if (existingUI) {
                existingUI.remove();
            }

            // Create main container
            const container = document.createElement('div');
            container.id = 'table-scraper-ui';
            container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                width: 400px;
                max-height: 80vh;
                background: white;
                border: 2px solid #333;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                z-index: 10000;
                font-family: Arial, sans-serif;
                font-size: 14px;
                overflow-y: auto;
            `;

            // Create header
            const header = document.createElement('div');
            header.style.cssText = `
                background: #333;
                color: white;
                padding: 15px;
                border-radius: 6px 6px 0 0;
                font-weight: bold;
                display: flex;
                justify-content: space-between;
                align-items: center;
            `;
            header.innerHTML = `
                <span>Table Scraper</span>
                <button id="close-scraper" style="background: none; border: none; color: white; font-size: 18px; cursor: pointer;">&times;</button>
            `;

            // Create content
            const content = document.createElement('div');
            content.style.cssText = 'padding: 15px;';

            if (this.tables.length === 0) {
                content.innerHTML = '<p>No tables found on this page.</p>';
            } else {
                content.innerHTML = `
                    <p><strong>Found ${this.tables.length} table(s) on this page:</strong></p>
                    <div id="table-list" style="margin: 10px 0;"></div>
                    <div style="margin-top: 15px;">
                        <label style="display: block; margin-bottom: 5px;">
                            <input type="checkbox" id="include-headers" checked> Include headers
                        </label>
                        <label style="display: block; margin-bottom: 10px;">
                            <input type="checkbox" id="select-all-tables"> Select all tables
                        </label>
                        <button id="scrape-selected" style="
                            background: #007cba;
                            color: white;
                            border: none;
                            padding: 10px 20px;
                            border-radius: 4px;
                            cursor: pointer;
                            margin-right: 10px;
                        ">Scrape Selected Tables</button>
                        <button id="scrape-all" style="
                            background: #28a745;
                            color: white;
                            border: none;
                            padding: 10px 20px;
                            border-radius: 4px;
                            cursor: pointer;
                        ">Scrape All Tables</button>
                    </div>
                `;

                this.createTableList(content);
            }

            container.appendChild(header);
            container.appendChild(content);
            document.body.appendChild(container);

            this.attachEventListeners();
        },

        // Create the table list
        createTableList: function (container) {
            const tableList = container.querySelector('#table-list');

            this.tables.forEach((table, index) => {
                const tableDiv = document.createElement('div');
                tableDiv.style.cssText = `
                    margin: 5px 0;
                    padding: 8px;
                    border: 1px solid #ddd;
                    border-radius: 4px;
                    background: #f9f9f9;
                `;

                // Get table preview (first few rows)
                const rows = Array.from(table.querySelectorAll('tr'));
                const preview = rows.slice(0, 3).map(row => {
                    const cells = Array.from(row.querySelectorAll('td, th'));
                    return cells.map(cell => cell.textContent.trim().substring(0, 20)).join(' | ');
                }).join('<br>');

                tableDiv.innerHTML = `
                    <label style="display: flex; align-items: flex-start; cursor: pointer;">
                        <input type="checkbox" class="table-checkbox" value="${index}" style="margin-right: 8px; margin-top: 2px;">
                        <div>
                            <strong>Table ${index + 1}</strong>
                            <div style="font-size: 12px; color: #666; margin-top: 4px;">
                                ${rows.length} rows, ${Array.from(table.querySelectorAll('td, th')).length / Math.max(rows.length, 1)} columns
                            </div>
                            <div style="font-size: 11px; color: #888; margin-top: 2px; max-height: 40px; overflow: hidden;">
                                ${preview}
                            </div>
                        </div>
                    </label>
                `;

                tableList.appendChild(tableDiv);
            });
        },

        // Attach event listeners
        attachEventListeners: function () {
            // Close button
            document.getElementById('close-scraper').onclick = () => {
                document.getElementById('table-scraper-ui').remove();
                window.tableScraperRunning = false;
            };

            // Select all checkbox
            const selectAllCheckbox = document.getElementById('select-all-tables');
            if (selectAllCheckbox) {
                selectAllCheckbox.onchange = (e) => {
                    const checkboxes = document.querySelectorAll('.table-checkbox');
                    checkboxes.forEach(cb => cb.checked = e.target.checked);
                };
            }

            // Scrape selected button
            const scrapeSelectedBtn = document.getElementById('scrape-selected');
            if (scrapeSelectedBtn) {
                scrapeSelectedBtn.onclick = () => this.scrapeSelectedTables();
            }

            // Scrape all button
            const scrapeAllBtn = document.getElementById('scrape-all');
            if (scrapeAllBtn) {
                scrapeAllBtn.onclick = () => this.scrapeAllTables();
            }
        },

        // Scrape selected tables
        scrapeSelectedTables: function () {
            const selectedCheckboxes = document.querySelectorAll('.table-checkbox:checked');
            const includeHeaders = document.getElementById('include-headers').checked;

            if (selectedCheckboxes.length === 0) {
                alert('Please select at least one table to scrape.');
                return;
            }

            let allData = [];
            selectedCheckboxes.forEach(checkbox => {
                const tableIndex = parseInt(checkbox.value);
                const table = this.tables[tableIndex];
                const tableData = this.extractTableData(table, includeHeaders);
                allData = allData.concat(tableData);
            });

            this.downloadData(allData, 'scraped_tables.csv');
        },

        // Scrape all tables
        scrapeAllTables: function () {
            const includeHeaders = document.getElementById('include-headers').checked;
            let allData = [];

            this.tables.forEach(table => {
                const tableData = this.extractTableData(table, includeHeaders);
                allData = allData.concat(tableData);
            });

            this.downloadData(allData, 'all_tables.csv');
        },

        // Download the data
        downloadData: function (data, filename) {
            if (data.length === 0) {
                alert('No data found to download.');
                return;
            }

            const csvContent = this.dataToCSV(data);
            this.downloadCSV(csvContent, filename);

            // Show success message
            const message = document.createElement('div');
            message.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: #28a745;
                color: white;
                padding: 15px 30px;
                border-radius: 4px;
                z-index: 10001;
                font-weight: bold;
            `;
            message.textContent = `Downloaded ${data.length} rows to ${filename}`;
            document.body.appendChild(message);

            setTimeout(() => {
                message.remove();
            }, 3000);
        }
    };

    // Initialize the scraper
    TableScraper.init();

})();
