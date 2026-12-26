// Sample data
        let components = {
            "capacitors": [
                {
                    "value": "100n",
                    "voltage": 50,
                    "package": "0805",
                    "type": "SMD ceramic",
                    "amount": 10,
                    "datasheets": [],
                    "kicad_symbol": "Capacitor_SMD",
                    "kicad_footprint": "Capacitor_SMD:C_0805_2012Metric",
                    "model_3d": "https://example.com/3dmodel.step"
                },
                {
                    "value": "10u",
                    "voltage": 25,
                    "package": "1206",
                    "type": "Electrolytic",
                    "amount": 5
                }
            ],
            "resistors": [
                {
                    "value": "22k",
                    "power": 0.125,
                    "package": "0805",
                    "amount": 25,
                    "datasheets": [],
                    "kicad_symbol": "Resistor_SMD",
                    "kicad_footprint": "Resistor_SMD:R_0805_2012Metric",
                    "model_3d": "https://example.com/resistor_3d.step"
                },
                {
                    "value": "4.7k",
                    "power": 0.25,
                    "package": "1206",
                    "amount": 15
                }
            ],
            "ics": [
                {
                    "name": "ATmega328P",
                    "package": "TQFP-32",
                    "type": "Microcontroller",
                    "amount": 5,
                    "datasheets": [],
                    "kicad_symbol": "MCU_Microchip_ATmega",
                    "kicad_footprint": "Package_QFP:TQFP-32_7x7mm_P0.8mm",
                    "model_3d": "https://example.com/atmega328p.step"
                },
                {
                    "name": "NE555",
                    "package": "DIP-8",
                    "type": "Timer",
                    "amount": 10
                }
            ]
        };

        const optionalFields = ['kicad_symbol', 'kicad_footprint', 'model_3d'];
        const fieldDefinitions = {
            value: { label: 'Value' },
            name: { label: 'Name' },
            voltage: { label: 'Voltage', type: 'number' },
            current: { label: 'Current', type: 'number', step: 0.001 },
            power: { label: 'Power', type: 'number', step: 0.001 },
            package: { label: 'Package' },
            type: { label: 'Type' },
            description: { label: 'Description' },
            socket: { label: 'Socket' },
            amount: { label: 'Amount', type: 'number', default: 1 },
            kicad_symbol: { label: 'KiCAD Symbol', required: false },
            kicad_footprint: { label: 'KiCAD Footprint', required: false },
            model_3d: { label: '3D Model Link', required: false }
        };
        const componentFields = {
            capacitors: ['value', 'voltage', 'package', 'type', 'amount', ...optionalFields],
            resistors: ['value', 'power', 'package', 'amount', ...optionalFields],
            diodes: ['name', 'voltage', 'current', 'description', 'package', 'amount', ...optionalFields],
            leds: ['name', 'package', 'amount', ...optionalFields],
            optocouples: ['name', 'package', 'amount', ...optionalFields],
            transistors: ['name', 'type', 'voltage', 'current', 'package', 'amount', ...optionalFields],
            ics: ['name', 'description', 'package', 'amount', ...optionalFields],
            vacuum_tubes: ['name', 'type', 'socket', 'amount', ...optionalFields],
            'soms/devboards': ['name', 'description', 'amount', ...optionalFields],
            sockets: ['name', 'description', 'amount', ...optionalFields],
            'buttons/switches': ['name', 'description', 'amount', ...optionalFields]
        };
        const optionalByCategory = { 'buttons/switches': ['description'] };

        // Fields to display in tables
        const tableDisplayFields = {
            capacitors: 'value voltage package type amount',
            resistors: 'value power package amount',
            diodes: 'name voltage current description package amount',
            leds: 'name package amount',
            optocouples: 'name package amount',
            transistors: 'name type voltage current package amount',
            ics: 'name description package amount',
            vacuum_tubes: 'name type socket amount',
            'soms/devboards': 'name description amount',
            sockets: 'name description amount',
            'buttons/switches': 'name description amount'
        };
        const collapsedCategories = new Set();
        const inventoryRoot = 'components_inventory/';
        const inventoryJsonPath = `${inventoryRoot}components_inventory.json`;
        let inventoryArchive = null;
        let datasheetFileSequence = 0;
        const datasheetObjectUrls = new Set();
        let hasUnsavedChanges = false;
        let inventoryRevision = 0;

        // Current selected component
        let selectedComponent = null;
        
        // Active filters
        let activeFilters = {
            text: "",
            fields: {}
        };

        // DOM elements
        const searchInput = document.getElementById('searchInput');
        const componentTables = document.getElementById('componentTables');
        const statsContent = document.getElementById('statsContent');
        const componentDetail = document.getElementById('componentDetail');
        const componentDetailContent = document.getElementById('componentDetailContent');
        const addComponentBtn = document.getElementById('addComponentBtn');
        const addComponentModal = document.getElementById('addComponentModal');
        const componentType = document.getElementById('componentType');
        const componentFieldsContainer = document.getElementById('componentFields');
        const addComponentForm = document.getElementById('addComponentForm');
        const closeModal = document.querySelector('.close');
        const deleteComponentBtn = document.getElementById('deleteComponentBtn');
        const activeFiltersContainer = document.getElementById('activeFilters');
        const initialModal = document.getElementById('initialModal');
        const createNewBtn = document.getElementById('createNewBtn');
        const openExistingBtn = document.getElementById('openExistingBtn');
        const openFileBtn = document.getElementById('openFileBtn');
        const saveFileBtn = document.getElementById('saveFileBtn');
        const fileInput = document.getElementById('fileInput');
        const themeToggleBtn = document.getElementById('themeToggleBtn');

        // Initialize the page
        function init() {
            // Show initial modal on first load
            initialModal.style.display = 'block';
            
            // Event listeners
            createNewBtn.addEventListener('click', createNewInventory);
            openExistingBtn.addEventListener('click', () => {
                initialModal.style.display = 'none';
                fileInput.click();
            });
            openFileBtn.addEventListener('click', () => fileInput.click());
            saveFileBtn.addEventListener('click', saveToFile);
            themeToggleBtn.addEventListener('click', toggleTheme);
            fileInput.addEventListener('change', handleFileOpen);
            searchInput.addEventListener('input', handleSearchInput);
            addComponentBtn.addEventListener('click', showAddComponentModal);
            closeModal.addEventListener('click', hideAddComponentModal);
            componentType.addEventListener('change', renderComponentFields);
            addComponentForm.addEventListener('submit', addNewComponent);
            deleteComponentBtn.addEventListener('click', deleteComponent);
            window.addEventListener('beforeunload', event => {
                if (hasUnsavedChanges) {
                    event.preventDefault();
                    event.returnValue = '';
                }
            });
            window.addEventListener('pagehide', () => {
                datasheetObjectUrls.forEach(objectUrl => URL.revokeObjectURL(objectUrl));
            });
            
            window.addEventListener('click', (event) => {
                if (event.target === addComponentModal) {
                    hideAddComponentModal();
                }
            });
        }

        function toggleTheme() {
            const isDark = document.documentElement.dataset.theme !== 'dark';
            document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
            themeToggleBtn.setAttribute('aria-pressed', String(isDark));
            themeToggleBtn.textContent = `Dark theme: ${isDark ? 'On' : 'Off'}`;
        }

        function markInventoryChanged() {
            inventoryRevision += 1;
            hasUnsavedChanges = true;
        }

        // Create a new empty inventory
        function createNewInventory() {
            components = {
                "capacitors": [],
                "resistors": [],
                "ics": []
            };
            inventoryArchive = new JSZip();
            inventoryArchive.folder(inventoryRoot);
            inventoryArchive.folder(`${inventoryRoot}Datasets/`);
            inventoryArchive.folder(`${inventoryRoot}Images/`);
            selectedComponent = null;
            markInventoryChanged();
            initialModal.style.display = 'none';
            componentDetail.style.display = 'none';
            document.getElementById('statsContainer').style.display = 'block';
            renderComponentTables();
            renderStats();
        }

        // Handle file open
        async function handleFileOpen(event) {
            const file = event.target.files[0];
            if (!file) return;

            try {
                const archive = await JSZip.loadAsync(file);
                const inventoryFile = archive.file(inventoryJsonPath);
                if (!inventoryFile) {
                    showNotification('This ZIP does not contain components_inventory/components_inventory.json.', 'error');
                    return;
                }

                const data = JSON.parse(await inventoryFile.async('string'));
                if (!validateComponentsData(data, archive)) {
                    showNotification('The inventory archive contains invalid component data or missing datasheet files.', 'error');
                    return;
                }

                const originalData = JSON.stringify(data);
                components = normalizeComponentsData(data);
                inventoryArchive = archive;
                inventoryRevision += 1;
                hasUnsavedChanges = JSON.stringify(components) !== originalData;
                initialModal.style.display = 'none';
                componentDetail.style.display = 'none';
                document.getElementById('statsContainer').style.display = 'block';
                selectedComponent = null;
                renderComponentTables();
                renderStats();
                showNotification('Inventory archive opened successfully!', 'success');
            } catch (error) {
                showNotification('Unable to open the inventory archive. Please select a valid ZIP file.', 'error');
                console.error('Error opening inventory archive:', error);
            } finally {
                event.target.value = '';
            }
        }

        // Validate components data structure
        function validateComponentsData(data, archive) {
            if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
            
            // Check if data has at least one component category
            const categories = Object.keys(data);
            if (categories.length === 0) return false;
            
            // Check each category is an array
            for (const category of categories) {
                if (!Array.isArray(data[category])) return false;
                
                // Check each component in the category has required fields
                for (const component of data[category]) {
                    if (!component || typeof component !== 'object' || Array.isArray(component)) return false;
                    // Check if component has either value or name field
                    if (!component.value && !component.name) return false;
                    if (!component.amount) return false;

                    if (component.datasheets !== undefined && !Array.isArray(component.datasheets)) return false;
                    for (const datasheet of component.datasheets || []) {
                        if (!datasheet || typeof datasheet.path !== 'string' ||
                            typeof datasheet.name !== 'string' || !datasheet.name) return false;
                        const fileName = datasheet.path.slice('Datasets/'.length);
                        if (!datasheet.path.startsWith('Datasets/') ||
                            !fileName ||
                            fileName === '.' ||
                            fileName === '..' ||
                            fileName.includes('\\') ||
                            fileName.includes('/')) return false;
                        if (archive && !archive.file(`${inventoryRoot}${datasheet.path}`)) return false;
                    }
                }
            }
            
            return true;
        }

        function normalizeComponentsData(data) {
            Object.values(data).forEach(category => {
                category.forEach(component => {
                    delete component.datasheet;
                    if (!Array.isArray(component.datasheets)) {
                        component.datasheets = [];
                    }
                });
            });
            return data;
        }

        // Save components and their datasheets in a ZIP archive
        async function saveToFile() {
            if (!inventoryArchive) {
                showNotification('Create or open an inventory archive before saving.', 'error');
                return;
            }

            const revisionAtSaveStart = inventoryRevision;
            try {
                inventoryArchive.file(inventoryJsonPath, JSON.stringify(components, null, 2));
                const archiveBlob = await inventoryArchive.generateAsync({
                    type: 'blob',
                    compression: 'DEFLATE',
                    compressionOptions: { level: 6 }
                });
                const downloadUrl = URL.createObjectURL(archiveBlob);
                const linkElement = document.createElement('a');
                linkElement.href = downloadUrl;
                linkElement.download = 'components_inventory.zip';
                linkElement.click();
                setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
                hasUnsavedChanges = inventoryRevision !== revisionAtSaveStart;
                showNotification('Inventory archive saved successfully!', 'success');
            } catch (error) {
                showNotification('Unable to save the inventory archive.', 'error');
                console.error('Error saving inventory archive:', error);
            }
        }

        // Show notification
        function showNotification(message, type) {
            // Create notification element
            const notification = document.createElement('div');
            notification.style.position = 'fixed';
            notification.style.bottom = '20px';
            notification.style.right = '20px';
            notification.style.padding = '15px';
            notification.style.borderRadius = '5px';
            notification.style.color = 'white';
            notification.style.zIndex = '1000';
            notification.style.maxWidth = '300px';
            
            // Set background color based on type
            if (type === 'success') {
                notification.style.backgroundColor = '#4CAF50';
            } else if (type === 'error') {
                notification.style.backgroundColor = '#f44336';
            }
            
            notification.textContent = message;
            document.body.appendChild(notification);
            
            // Remove notification after 3 seconds
            setTimeout(() => {
                notification.parentNode.removeChild(notification);
            }, 3000);
        }

        // Handle search input with parsing for filters
        function handleSearchInput() {
            const searchValue = searchInput.value;
            
            // Parse search input for filters
            const parsed = parseSearchInput(searchValue);
            activeFilters = parsed;
            
            // Render active filter tags
            renderActiveFilters();
            
            // Filter components
            filterComponents();
        }

        // Parse search input for text and field filters
        function parseSearchInput(searchValue) {
            const filters = {
                text: "",
                fields: {}
            };
            
            if (!searchValue.trim()) {
                return filters;
            }
            
            // Split by spaces but keep quoted phrases together
            const tokens = searchValue.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
            
            for (const token of tokens) {
                // Check if it's a field filter (contains colon)
                if (token.includes(':')) {
                    const [field, value] = token.split(':', 2);
                    const trimmedField = field.trim().toLowerCase();
                    const trimmedValue = value.trim().replace(/"/g, '');
                    
                    if (trimmedField && trimmedValue && trimmedField !== 'amount') {
                        filters.fields[trimmedField] = trimmedValue;
                    }
                } else {
                    // It's a text search term
                    const trimmedToken = token.trim().replace(/"/g, '');
                    if (trimmedToken) {
                        filters.text += (filters.text ? ' ' : '') + trimmedToken;
                    }
                }
            }
            
            return filters;
        }

        // Render active filter tags
        function renderActiveFilters() {
            activeFiltersContainer.innerHTML = '';
            
            // Render text filter if any
            if (activeFilters.text) {
                const tag = createFilterTag('Text', activeFilters.text, 'text');
                activeFiltersContainer.appendChild(tag);
            }
            
            // Render field filters
            for (const field in activeFilters.fields) {
                const tag = createFilterTag(field, activeFilters.fields[field], field);
                activeFiltersContainer.appendChild(tag);
            }
        }

        // Create a filter tag element
        function createFilterTag(field, value, key) {
            const tag = document.createElement('div');
            tag.className = 'filter-tag';
            tag.innerHTML = `
                ${field}: ${value}
                <span class="remove-filter" data-key="${key}">×</span>
            `;
            
            // Add event listener to remove filter
            tag.querySelector('.remove-filter').addEventListener('click', removeFilter);
            
            return tag;
        }

        // Remove a filter
        function removeFilter(event) {
            const key = event.target.dataset.key;
            
            if (key === 'text') {
                activeFilters.text = "";
            } else {
                delete activeFilters.fields[key];
            }
            
            // Rebuild search input
            updateSearchInputFromFilters();
            
            // Re-render active filters
            renderActiveFilters();
            
            // Re-filter components
            filterComponents();
        }

        // Update search input from active filters
        function updateSearchInputFromFilters() {
            const parts = [];
            
            if (activeFilters.text) {
                parts.push(activeFilters.text);
            }
            
            for (const field in activeFilters.fields) {
                parts.push(`${field}:${activeFilters.fields[field]}`);
            }
            
            searchInput.value = parts.join(' ');
        }

        // Filter components based on active filters
        function filterComponents() {
            const rows = document.querySelectorAll('.component-table tbody tr');
            
            rows.forEach(row => {
                const category = row.dataset.category;
                const index = parseInt(row.dataset.index);
                const component = components[category][index];
                
                let show = true;
                
                // Check field filters
                for (const field in activeFilters.fields) {
                    const filterValue = activeFilters.fields[field].toLowerCase();
                    
                    // Find matching property in component (case insensitive)
                    let componentValue = null;
                    for (const prop in component) {
                        if (prop.toLowerCase() === field && prop !== 'amount') {
                            componentValue = String(component[prop]).toLowerCase();
                            break;
                        }
                    }
                    
                    if (componentValue === null || !componentValue.includes(filterValue)) {
                        show = false;
                        break;
                    }
                }
                
                // Check text filter if no field filters failed
                if (show && activeFilters.text) {
                    const searchText = activeFilters.text.toLowerCase();
                    let textMatch = false;
                    
                    // Check value field or name field
                    if (component.value && String(component.value).toLowerCase().includes(searchText)) {
                        textMatch = true;
                    } else if (component.name && String(component.name).toLowerCase().includes(searchText)) {
                        textMatch = true;
                    }
                    
                    // Check description field if exists
                    if (!textMatch && component.description && String(component.description).toLowerCase().includes(searchText)) {
                        textMatch = true;
                    }
                    
                    // Check type field
                    if (!textMatch && component.type && String(component.type).toLowerCase().includes(searchText)) {
                        textMatch = true;
                    }
                    
                    if (!textMatch) {
                        show = false;
                    }
                }
                
                // Show or hide the row
                row.style.display = show ? '' : 'none';
            });
        }

        // Get component identifier (value or name)
        function getComponentIdentifier(component) {
            return component.value || component.name || '';
        }

        // Render component tables
        function renderComponentTables() {
            componentTables.innerHTML = '';
            
            // Sort categories alphabetically
            const sortedCategories = Object.keys(components).sort();
            
            sortedCategories.forEach(category => {
                if (components[category].length === 0) return;
                
                const categoryDiv = document.createElement('div');
                categoryDiv.className = 'component-category';
                
                const tableId = `component-table-${category.replace(/[^a-z0-9_-]/gi, '-')}`;
                const table = document.createElement('table');
                table.className = 'component-table';
                table.id = tableId;
                table.hidden = collapsedCategories.has(category);
                
                // Create table header
                const thead = document.createElement('thead');
                const headerRow = document.createElement('tr');
                
                // Get fields to display for this component type
                const fields = tableDisplayFields[category].split(' ');
                fields.forEach(field => {
                    const th = document.createElement('th');
                    th.textContent = field.charAt(0).toUpperCase() + field.slice(1);
                    headerRow.appendChild(th);
                });
                
                thead.appendChild(headerRow);
                table.appendChild(thead);
                
                // Create table body - sort components by value/name
                const tbody = document.createElement('tbody');
                const sortedComponents = [...components[category]].sort((a, b) => {
                    const aIdentifier = getComponentIdentifier(a).toLowerCase();
                    const bIdentifier = getComponentIdentifier(b).toLowerCase();
                    return aIdentifier.localeCompare(bIdentifier);
                });
                
                sortedComponents.forEach((component, index) => {
                    const row = document.createElement('tr');
                    row.dataset.category = category;
                    row.dataset.index = components[category].indexOf(component);
                    
                    fields.forEach(field => {
                        const td = document.createElement('td');
                        td.textContent = component[field] || '';
                        row.appendChild(td);
                    });
                    
                    row.addEventListener('click', () => showComponentDetail(category, row.dataset.index));
                    tbody.appendChild(row);
                });
                
                table.appendChild(tbody);
                
                // Add category title
                const heading = document.createElement('div');
                heading.className = 'component-category-heading';
                const title = document.createElement('h3');
                title.textContent = category.charAt(0).toUpperCase() + category.slice(1);
                const toggle = document.createElement('button');
                toggle.type = 'button';
                toggle.className = 'table-toggle-button';
                toggle.setAttribute('aria-controls', tableId);
                const toggleIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                toggleIcon.setAttribute('viewBox', '0 0 24 24');
                toggleIcon.setAttribute('aria-hidden', 'true');
                const toggleIconPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                toggleIconPath.setAttribute('fill', 'none');
                toggleIconPath.setAttribute('stroke', 'currentColor');
                toggleIconPath.setAttribute('stroke-width', '2');
                toggleIconPath.setAttribute('stroke-linecap', 'round');
                toggleIconPath.setAttribute('stroke-linejoin', 'round');
                toggleIcon.appendChild(toggleIconPath);
                toggle.appendChild(toggleIcon);
                const updateToggle = () => {
                    const isExpanded = !table.hidden;
                    toggle.setAttribute('aria-expanded', String(isExpanded));
                    toggle.setAttribute('aria-label', `${isExpanded ? 'Collapse' : 'Expand'} ${title.textContent}`);
                    toggleIconPath.setAttribute('d', isExpanded ? 'M6 9l6 6 6-6' : 'M9 18l6-6-6-6');
                };
                updateToggle();
                toggle.addEventListener('click', () => {
                    table.hidden = !table.hidden;
                    updateToggle();
                    if (table.hidden) {
                        collapsedCategories.add(category);
                    } else {
                        collapsedCategories.delete(category);
                    }
                });
                heading.append(toggle, title);
                categoryDiv.appendChild(heading);
                categoryDiv.appendChild(table);
                
                componentTables.appendChild(categoryDiv);
            });
        }

        // Render statistics
        function renderStats() {
            statsContent.innerHTML = '';
            
            let totalComponents = 0;
            let totalAmount = 0;
            const categoryStats = {};
            
            Object.keys(components).forEach(category => {
                const count = components[category].length;
                const amount = components[category].reduce((sum, comp) => sum + comp.amount, 0);
                
                totalComponents += count;
                totalAmount += amount;
                
                categoryStats[category] = {
                    count,
                    amount
                };
            });
            
            const statsHtml = `
                <p><strong>Total Component Types:</strong> ${totalComponents}</p>
                <p><strong>Total Quantity:</strong> ${totalAmount}</p>
                <h4>By Category:</h4>
                <ul>
                    ${Object.keys(categoryStats).map(category => 
                        `<li>${category.charAt(0).toUpperCase() + category.slice(1)}: ${categoryStats[category].count} types, ${categoryStats[category].amount} units</li>`
                    ).join('')}
                </ul>
            `;
            
            statsContent.innerHTML = statsHtml;
        }

        // Show component detail
        function showComponentDetail(category, index) {
            selectedComponent = { category, index };
            const component = components[category][index];
            const basicSection = document.createElement('div');
            basicSection.className = 'readonly-section';
            Object.keys(component)
                .filter(field => ![...optionalFields, 'amount', 'datasheets'].includes(field))
                .forEach(field => {
                    const row = document.createElement('div');
                    row.className = 'readonly-field';
                    const label = document.createElement('label');
                    label.textContent = `${field.charAt(0).toUpperCase() + field.slice(1)}:`;
                    const value = document.createElement('span');
                    value.textContent = component[field] || '';
                    row.append(label, value);
                    basicSection.appendChild(row);
                });

            const amountField = createInputField('amount', component.amount, {
                className: 'detail-field',
                id: 'detail-amount',
                label: 'Amount',
                required: false
            });
            const documentationSection = createDatasheetsSection(component, 'detailDatasheets');
            componentDetailContent.replaceChildren(basicSection, amountField, documentationSection);
            amountField.querySelector('input').addEventListener('change', event => {
                updateComponentAmount(category, index, event.currentTarget);
            });
            documentationSection.querySelector('input[type="file"]').addEventListener('change', event => {
                handleDocumentationUpload(category, index, event.currentTarget);
            });
            document.getElementById('statsContainer').style.display = 'none';
            componentDetail.style.display = 'block';
        }

        function createInputField(name, value, options = {}) {
            const definition = fieldDefinitions[name];
            const {
                className = 'form-group',
                id = name,
                label = definition.label,
                required = definition.required !== false,
                showRequired = false
            } = options;
            const group = document.createElement('div');
            group.className = className;
            const labelElement = document.createElement('label');
            labelElement.htmlFor = id;
            labelElement.textContent = label + (showRequired && required ? ' *' : '');
            const input = document.createElement('input');
            input.type = definition.type || 'text';
            input.id = id;
            input.name = name;
            input.required = required;
            input.value = value ?? definition.default ?? '';
            if (definition.step) input.step = definition.step;
            group.append(labelElement, input);
            return group;
        }

        function createDatasheetsSection(component, inputId) {
            const section = document.createElement('div');
            section.className = 'documentation-section';
            const heading = document.createElement('h4');
            heading.textContent = 'Documentation';
            section.appendChild(heading);

            const datasheets = component.datasheets || [];
            if (datasheets.length) {
                const list = document.createElement('ul');
                datasheets.forEach(datasheet => {
                    const item = document.createElement('li');
                    const link = document.createElement('a');
                    link.href = '#';
                    link.textContent = datasheet.name;
                    link.addEventListener('click', event => openDatasheet(event, datasheet));
                    item.appendChild(link);
                    list.appendChild(item);
                });
                section.appendChild(list);
            } else {
                const emptyMessage = document.createElement('p');
                emptyMessage.textContent = 'No documents added.';
                section.appendChild(emptyMessage);
            }

            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.id = inputId;
            fileInput.className = 'documentation-file-input';
            fileInput.accept = '.pdf,application/pdf';
            fileInput.multiple = true;
            const uploadButton = document.createElement('label');
            uploadButton.className = 'file-button documentation-upload-button';
            uploadButton.htmlFor = inputId;
            uploadButton.textContent = 'Add PDF Documents';
            section.append(fileInput, uploadButton);
            return section;
        }

        function appendDatasheetsToComponent(component, files) {
            const selectedFiles = Array.from(files);
            if (selectedFiles.some(file => !file.name.toLowerCase().endsWith('.pdf'))) {
                showNotification('Only PDF documentation files are supported.', 'error');
                return false;
            }
            if (!selectedFiles.length) return true;
            if (!inventoryArchive) {
                showNotification('Create or open an inventory archive before adding datasheets.', 'error');
                return false;
            }

            if (!Array.isArray(component.datasheets)) {
                component.datasheets = [];
            }
            selectedFiles.forEach(file => {
                const safeName = file.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
                let storedName;
                let archivePath;
                do {
                    datasheetFileSequence += 1;
                    storedName = `${Date.now().toString(36)}-${datasheetFileSequence}-${safeName}`;
                    archivePath = `${inventoryRoot}Datasets/${storedName}`;
                } while (inventoryArchive.file(archivePath));

                inventoryArchive.file(archivePath, file);
                component.datasheets.push({
                    path: `Datasets/${storedName}`,
                    name: file.name
                });
            });
            markInventoryChanged();
            return true;
        }

        function openDatasheet(event, datasheet) {
            event.preventDefault();
            if (!inventoryArchive) {
                showNotification('Open an inventory archive before opening datasheets.', 'error');
                return;
            }

            const archiveEntry = inventoryArchive.file(`${inventoryRoot}${datasheet.path}`);
            if (!archiveEntry) {
                showNotification(`Document file not found: ${datasheet.name}`, 'error');
                return;
            }

            const previewWindow = window.open('', '_blank');
            if (!previewWindow) {
                showNotification('Allow pop-ups to open datasheets in a new tab.', 'error');
                return;
            }
            previewWindow.opener = null;
            archiveEntry.async('uint8array').then(bytes => {
                if (previewWindow.closed) return;
                const pdfBlob = new Blob([bytes], { type: 'application/pdf' });
                const objectUrl = URL.createObjectURL(pdfBlob);
                datasheetObjectUrls.add(objectUrl);
                previewWindow.location.href = objectUrl;
            }).catch(error => {
                previewWindow.close();
                showNotification(`Unable to open document: ${datasheet.name}`, 'error');
                console.error('Error opening document:', error);
            });
        }

        function updateComponentAmount(category, index, amountInput) {
            const newAmount = amountInput.value === '' ? NaN : Number(amountInput.value);
            if (!Number.isInteger(newAmount) || newAmount < 0) {
                alert('Please enter a valid amount');
                amountInput.value = components[category][index].amount;
                return;
            }

            if (components[category][index].amount === newAmount) return;
            components[category][index].amount = newAmount;
            markInventoryChanged();
            renderComponentTables();
            renderStats();
            showNotification('Amount updated successfully!', 'success');
        }

        function handleDocumentationUpload(category, index, fileInput) {
            const component = components[category][index];
            if (!appendDatasheetsToComponent(component, fileInput.files)) {
                fileInput.value = '';
                return;
            }

            fileInput.value = '';
            showComponentDetail(category, index);
            showNotification('Documentation added successfully!', 'success');
        }

        // Delete component
        function deleteComponent() {
            if (!selectedComponent) return;
            
            if (confirm('Are you sure you want to delete this component?')) {
                components[selectedComponent.category].splice(selectedComponent.index, 1);
                markInventoryChanged();
                
                renderComponentTables();
                renderStats();
                
                document.getElementById('statsContainer').style.display = 'block';
                componentDetail.style.display = 'none';
                
                selectedComponent = null;
                
                showNotification('Component deleted successfully!', 'success');
            }
        }

        // Show add component modal
        function showAddComponentModal() {
            addComponentModal.style.display = 'block';
            componentType.value = '';
            componentFieldsContainer.innerHTML = '';
        }

        // Hide add component modal
        function hideAddComponentModal() {
            addComponentModal.style.display = 'none';
        }

        // Render component fields based on selected type
        function renderComponentFields() {
            const type = componentType.value;
            if (!type) {
                componentFieldsContainer.innerHTML = '';
                return;
            }
            
            componentFieldsContainer.innerHTML = '';
            
            const fields = componentFields[type];
            fields.filter(field => !optionalFields.includes(field)).forEach(field => {
                const required = !(optionalByCategory[type] || []).includes(field) &&
                    fieldDefinitions[field].required !== false;
                componentFieldsContainer.appendChild(createInputField(field, undefined, {
                    required,
                    showRequired: true
                }));
            });

            const fieldsToRender = fields.filter(field => optionalFields.includes(field));
            if (fieldsToRender.length) {
                const optionalSection = document.createElement('div');
                optionalSection.className = 'optional-fields';
                optionalSection.innerHTML = '<h4>Optional Fields</h4>';
                fieldsToRender.forEach(field => {
                    optionalSection.appendChild(createInputField(field, undefined, { required: false }));
                });
                componentFieldsContainer.appendChild(optionalSection);
            }
            componentFieldsContainer.appendChild(createDatasheetsSection({ datasheets: [] }, 'newDatasheets'));
        }

        // Add new component
        function addNewComponent(event) {
            event.preventDefault();
            
            const type = componentType.value;
            if (!type) {
                alert('Please select a component type');
                return;
            }
            
            const newComponent = {};
            componentFields[type].forEach(field => {
                const input = document.getElementById(field);
                newComponent[field] = fieldDefinitions[field].type === 'number'
                    ? parseFloat(input.value) || 0
                    : input.value;
            });
            newComponent.datasheets = [];
            if (!appendDatasheetsToComponent(newComponent, document.getElementById('newDatasheets').files)) return;
            
            if(!(type in components)) {
                components[type] = [];
            }
            components[type].push(newComponent);
            markInventoryChanged();
            
            renderComponentTables();
            renderStats();
            hideAddComponentModal();
            
            showNotification('Component added successfully!', 'success');
        }

        // Initialize the page when DOM is loaded
        document.addEventListener('DOMContentLoaded', init);
