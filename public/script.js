
document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    // Custom element classes
    class SideBar extends HTMLElement {
        constructor() {
            super();
            this.attachShadow({ mode: 'open' });
            this.shadowRoot.innerHTML = `
                <style>
                    :host {
                        display: flex;
                        flex-direction: column;
                        width: 240px;
                        background-color: var(--bg-medium);
                        padding: 1.5rem;
                        border-right: 1px solid var(--border-color);
                        transition: width 0.3s ease;
                    }
                    .nav-header {
                        padding: 0 0.5rem;
                        margin-bottom: 2rem;
                    }
                    h1 {
                        font-size: 1.8rem;
                        font-weight: 700;
                        color: var(--accent-blue);
                        text-align: center;
                    }
                    nav ul {
                        list-style: none;
                        padding: 0;
                        margin: 0;
                        display: flex;
                        flex-direction: column;
                        gap: 0.75rem;
                    }
                    a {
                        color: var(--text-secondary);
                        text-decoration: none;
                        padding: 0.8rem 1rem;
                        border-radius: 8px;
                        transition: background-color 0.2s, color 0.2s;
                        display: flex;
                        align-items: center;
                        gap: 1rem;
                        font-weight: 500;
                    }
                    a:hover {
                        background-color: var(--bg-light);
                        color: var(--text-primary);
                    }
                    a.active {
                        background-color: var(--accent-blue);
                        color: #fff;
                    }
                </style>
                <div class="nav-header">
                    <h1>MC Panel</h1>
                </div>
                <nav>
                    <ul>
                        <li><a href="#servers" class="active">Servers</a></li>
                        <li><a href="#create">Create Server</a></li>
                        <li><a href="#modpacks">Install Modpacks</a></li>
                        <li><a href="#logs">Console Logs</a></li>
                    </ul>
                </nav>
            `;
        }

        connectedCallback() {
            this.shadowRoot.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.shadowRoot.querySelector('a.active').classList.remove('active');
                    e.target.classList.add('active');
                    this.dispatchEvent(new CustomEvent('navigate', {
                        detail: { href: e.target.getAttribute('href') },
                        bubbles: true,
                        composed: true
                    }));
                });
            });
        }
    }

    class ServerControls extends HTMLElement {
         constructor() {
            super();
            this.attachShadow({ mode: 'open' });
            this.shadowRoot.innerHTML = `
                <style>
                    /* Using global styles, but can add specifics here */
                    :host { display: block; }
                    .controls-card {
                        background-color: var(--bg-medium);
                        border-radius: 12px;
                        padding: 1.5rem;
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                    }
                    .status-display {
                        font-size: 1.1rem;
                        display: flex;
                        align-items: center;
                        gap: 10px;
                        color: var(--text-secondary);
                    }
                    .status-indicator {
                        width: 15px;
                        height: 15px;
                        border-radius: 50%;
                        background-color: var(--accent-red); /* Default to stopped */
                        box-shadow: 0 0 8px rgba(0,0,0,0.5);
                    }
                    .status-indicator.running {
                        background-color: var(--accent-green);
                    }
                    .actions { display: flex; gap: 1rem; }
                    .btn {
                        padding: 0.75rem 1.25rem; border: none; border-radius: 8px; cursor: pointer; font-size: 0.95rem; font-weight: 500;
                        transition: all 0.2s ease-in-out; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
                        box-shadow: 0 2px 5px var(--shadow-color-dark); text-decoration: none; color: #fff;
                    }
                    .btn-danger { background-color: var(--accent-red); }
                </style>
                <div class="controls-card">
                    <div class="status-display">
                        <div id="status-indicator" class="status-indicator"></div>
                        <span id="active-server-name">No server is running</span>
                    </div>
                    <div class="actions">
                        <button id="stop-btn" class="btn btn-danger">Stop Server</button>
                    </div>
                </div>
            `;
        }

        connectedCallback() {
            this.stopBtn = this.shadowRoot.getElementById('stop-btn');
            this.statusIndicator = this.shadowRoot.getElementById('status-indicator');
            this.activeServerName = this.shadowRoot.getElementById('active-server-name');

            this.stopBtn.addEventListener('click', () => socket.emit('stop-script'));

            socket.on('script-started', (serverDir) => this.updateStatus(true, serverDir));
            socket.on('script-stopped', () => this.updateStatus(false));
            socket.on('existing-servers', ({ activeServer }) => this.updateStatus(!!activeServer, activeServer));
        }

        updateStatus(isRunning, serverName = 'No server is running') {
            this.statusIndicator.classList.toggle('running', isRunning);
            this.activeServerName.textContent = isRunning ? `Running: ${serverName}` : 'No server is running';
            this.stopBtn.disabled = !isRunning;
        }
    }

    class ServerList extends HTMLElement {
        constructor() {
            super();
            this.attachShadow({ mode: 'open' });
            this.shadowRoot.innerHTML = `
                <style>
                    :host { display: block; }
                    h2 { font-size: 1.75rem; font-weight: 500; color: var(--text-primary); padding-bottom: 0.5rem; border-bottom: 1px solid var(--border-color); margin-bottom: 1.5rem; }
                    .list-container {
                        display: grid;
                        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
                        gap: 1.5rem;
                    }
                    .server-card {
                        background-color: var(--bg-medium); border-radius: 12px; padding: 1.5rem; border: 1px solid var(--border-color);
                        box-shadow: 0 4px 12px var(--shadow-color-dark); transition: all 0.2s ease-in-out;
                        display: flex; flex-direction: column; gap: 1rem;
                    }
                    .server-card:hover { transform: translateY(-4px); box-shadow: 0 8px 20px var(--shadow-color-dark); }
                    .server-name { font-size: 1.3rem; font-weight: 500; color: var(--text-primary); }
                    .card-actions { display: flex; gap: 0.75rem; margin-top: auto; }
                    .btn {
                        padding: 0.5rem 1rem; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; font-weight: 500;
                        transition: all 0.2s ease-in-out; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
                        box-shadow: 0 2px 4px var(--shadow-color-dark); text-decoration: none; color: #fff; flex-grow: 1;
                    }
                    .btn-success { background-color: var(--accent-green); }
                    .btn-danger { background-color: var(--accent-red); }
                </style>
                <section>
                    <h2>Available Servers</h2>
                    <div id="server-list-container" class="list-container"></div>
                </section>
            `;
        }

        connectedCallback() {
            this.container = this.shadowRoot.getElementById('server-list-container');
            socket.on('existing-servers', ({ servers }) => this.render(servers));
            socket.emit('get-existing-servers');
        }

        render(servers) {
            this.container.innerHTML = '';
            if (!servers || servers.length === 0) {
                this.container.innerHTML = '<p>No servers found. Create one to get started!</p>';
                return;
            }
            servers.forEach(serverName => {
                const card = document.createElement('div');
                card.className = 'server-card';
                card.innerHTML = `
                    <div class="server-name">${serverName}</div>
                    <div class="card-actions">
                        <button class="btn btn-success start-btn">Start</button>
                        <button class="btn btn-danger delete-btn">Delete</button>
                    </div>
                `;
                card.querySelector('.start-btn').addEventListener('click', () => {
                    socket.emit('start-script', { serverDir: serverName });
                });
                card.querySelector('.delete-btn').addEventListener('click', () => {
                    if (confirm(`Are you sure you want to delete the server '${serverName}'? This cannot be undone.`)) {
                        socket.emit('delete-server', serverName);
                    }
                });
                this.container.appendChild(card);
            });
        }
    }
    
    class CreateServerForm extends HTMLElement {
        constructor() {
            super();
            this.attachShadow({ mode: 'open' });
            this.shadowRoot.innerHTML = `
                <style>
                    /* Form styles */
                    :host { display: block; }
                     h2 { font-size: 1.75rem; font-weight: 500; color: var(--text-primary); padding-bottom: 0.5rem; border-bottom: 1px solid var(--border-color); margin-bottom: 1.5rem; }
                    .form-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                        gap: 1.5rem;
                    }
                    .form-group { display: flex; flex-direction: column; gap: 0.5rem; }
                    label { font-weight: 500; color: var(--text-secondary); }
                    input, select {
                        width: 100%; padding: 0.75rem; background-color: var(--bg-light); border: 1px solid var(--border-color);
                        color: var(--text-primary); border-radius: 6px; font-size: 1rem;
                    }
                    .btn-primary { background-color: var(--accent-blue); color: #fff; grid-column: 1 / -1; margin-top: 1rem; }
                     button {
                        padding: 0.75rem 1.25rem; border: none; border-radius: 8px; cursor: pointer; font-size: 0.95rem; font-weight: 500;
                        transition: all 0.2s ease-in-out; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
                        box-shadow: 0 2px 5px var(--shadow-color-dark); text-decoration: none; color: #fff;
                    }
                </style>
                <section>
                    <h2>Create New Server</h2>
                    <form id="create-form">
                        <div class="form-grid">
                            <div class="form-group">
                                <label for="server-name">Server Name</label>
                                <input type="text" id="server-name" placeholder="e.g., MySurvivalServer" required>
                            </div>
                            <div class="form-group">
                                <label for="server-type">Server Type</label>
                                <select id="server-type" required>
                                    <option value="" disabled selected>Choose type...</option>
                                    <option value="vanilla">Vanilla</option>
                                    <option value="paper">Paper</option>
                                    <option value="purpur">Purpur</option>
                                    <option value="spigot">Spigot</option>
                                    <option value="fabric">Fabric</option>
                                    <option value="forge">Forge</option>
                                    <option value="neoforge">NeoForge</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="version-name">Version</label>
                                <select id="version-name" required>
                                    <option value="">Select server type first</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="ram-amount">RAM (GB)</label>
                                <input type="number" id="ram-amount" value="2" min="1" required>
                            </div>
                        </div>
                        <button type="submit" class="btn-primary">Create Server</button>
                    </form>
                </section>
            `;
        }

        connectedCallback() {
            const form = this.shadowRoot.getElementById('create-form');
            const serverTypeSelect = this.shadowRoot.getElementById('server-type');
            const versionNameSelect = this.shadowRoot.getElementById('version-name');

            serverTypeSelect.addEventListener('change', (e) => {
                versionNameSelect.innerHTML = '<option>Loading...</option>';
                socket.emit('get-versions-for-type', e.target.value);
            });

            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const serverName = this.shadowRoot.getElementById('server-name').value;
                const serverType = serverTypeSelect.value;
                const versionName = versionNameSelect.value;
                const ram = this.shadowRoot.getElementById('ram-amount').value;
                socket.emit('create-generic-server', { serverName, serverType, versionName, ram });
            });

            socket.on('version-list', ({ type, versions }) => {
                if (serverTypeSelect.value !== type) return;
                versionNameSelect.innerHTML = '';
                versions.forEach(version => {
                    const option = document.createElement('option');
                    if (typeof version === 'object') {
                        option.value = version.value;
                        option.textContent = version.text;
                    } else {
                        option.value = version;
                        option.textContent = version;
                    }
                    versionNameSelect.appendChild(option);
                });
            });
        }
    }
    
    class ServerLogs extends HTMLElement {
        constructor() {
            super();
            this.attachShadow({ mode: 'open' });
            this.shadowRoot.innerHTML = `
                <style>
                    :host { display: block; }
                    h2 { font-size: 1.75rem; font-weight: 500; color: var(--text-primary); padding-bottom: 0.5rem; border-bottom: 1px solid var(--border-color); margin-bottom: 1.5rem; }
                    pre {
                        font-family: var(--font-family-mono); white-space: pre-wrap; word-break: break-all;
                        background-color: #1e1e1e; padding: 1rem; border-radius: 8px; border: 1px solid var(--border-color);
                        min-height: 400px; max-height: 60vh; overflow-y: auto;
                    }
                    .terminal-input-wrapper { display: flex; margin-top: 1rem; gap: 1rem; }
                    input {
                        flex-grow: 1; width: 100%; padding: 0.75rem; background-color: var(--bg-light); border: 1px solid var(--border-color);
                        color: var(--text-primary); border-radius: 6px; font-size: 1rem; font-family: var(--font-family-mono);
                    }
                </style>
                <section>
                    <h2>Console & Logs</h2>
                    <h3>Creation / Deletion Log</h3>
                    <pre id="creation-status"></pre>
                    <h3>Live Server Console</h3>
                    <pre id="terminal-output"></pre>
                    <div class="terminal-input-wrapper">
                        <span>&gt;</span>
                        <input type="text" id="terminal-command" placeholder="Enter a command...">
                    </div>
                </section>
            `;
        }

        connectedCallback() {
            const creationLog = this.shadowRoot.getElementById('creation-status');
            const terminalOutput = this.shadowRoot.getElementById('terminal-output');
            const terminalInput = this.shadowRoot.getElementById('terminal-command');

            const autoScroll = (el) => {
                el.scrollTop = el.scrollHeight;
            };

            socket.on('creation-status', (msg) => {
                creationLog.textContent += msg;
                autoScroll(creationLog);
            });
            socket.on('terminal-output', (msg) => {
                terminalOutput.textContent += msg;
                autoScroll(terminalOutput);
            });
            socket.on('script-stopped', () => {
                terminalOutput.textContent += '\n--- Server stopped --- \n';
                autoScroll(terminalOutput);
            });


            terminalInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && e.target.value) {
                    socket.emit('terminal-command', e.target.value);
                    e.target.value = '';
                }
            });
        }
    }

    class ModpackInstaller extends HTMLElement {
        constructor() {
            super();
            this.attachShadow({ mode: 'open' });
            this.shadowRoot.innerHTML = `
                 <style>
                    :host { display: block; }
                    h2 { font-size: 1.75rem; font-weight: 500; color: var(--text-primary); padding-bottom: 0.5rem; border-bottom: 1px solid var(--border-color); margin-bottom: 1.5rem; }
                   .modpack-tabs { display: flex; gap: 0.5rem; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); }
                   .modpack-tab {
                       padding: 0.75rem 1.5rem; border: none; background: transparent; color: var(--text-secondary); cursor: pointer;
                       border-bottom: 3px solid transparent; transition: all 0.2s; font-size: 1rem;
                   }
                   .modpack-tab.active[data-source="curseforge"] { color: var(--curseforge-orange); border-bottom-color: var(--curseforge-orange); }
                   .modpack-tab.active[data-source="modrinth"] { color: var(--modrinth-green); border-bottom-color: var(--modrinth-green); }

                   #modpack-search-form { display: flex; gap: 1rem; margin-bottom: 1.5rem; }
                   #modpack-search-query { flex-grow: 1; }
                   
                   .results-grid {
                       display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem;
                   }
                   .modpack-card {
                        background-color: var(--bg-medium); border-radius: 12px; padding: 1.5rem;
                        border-top: 4px solid var(--border-color);
                        display: flex; flex-direction: column; gap: 1rem;
                   }
                    .modpack-card[data-source="curseforge"] { border-top-color: var(--curseforge-orange); }
                    .modpack-card[data-source="modrinth"] { border-top-color: var(--modrinth-green); }
                    
                    .modpack-header { display: flex; gap: 1rem; align-items: center; }
                    .modpack-icon { width: 64px; height: 64px; border-radius: 8px; flex-shrink: 0; background-color: var(--bg-dark); }
                    .modpack-title { font-size: 1.2rem; font-weight: 500; }
                    .modpack-author { font-size: 0.9rem; color: var(--text-secondary); }
                    .modpack-description { font-size: 0.9rem; color: var(--text-secondary); flex-grow: 1; }
                    .install-btn { width: 100%; margin-top: auto; }
                    .btn {
                        padding: 0.5rem 1rem; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; font-weight: 500;
                        transition: all 0.2s ease-in-out; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
                        box-shadow: 0 2px 4px var(--shadow-color-dark); text-decoration: none; color: #fff; flex-grow: 1;
                    }
                 </style>
                 <section>
                    <h2>Install Modpacks</h2>
                    <div class="modpack-tabs">
                        <button class="modpack-tab active" data-source="curseforge">CurseForge</button>
                        <button class="modpack-tab" data-source="modrinth">Modrinth</button>
                    </div>
                    <form id="modpack-search-form">
                        <input type="text" id="modpack-search-query" placeholder="Search for modpacks..." required>
                        <button type="submit" class="btn btn-primary">Search</button>
                    </form>
                    <div id="modpack-search-results" class="results-grid"></div>
                 </section>
            `;
        }

        connectedCallback() {
            this.currentSource = 'curseforge';
            this.form = this.shadowRoot.getElementById('modpack-search-form');
            this.queryInput = this.shadowRoot.getElementById('modpack-search-query');
            this.resultsContainer = this.shadowRoot.getElementById('modpack-search-results');
            this.tabs = this.shadowRoot.querySelectorAll('.modpack-tab');

            this.tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    this.shadowRoot.querySelector('.modpack-tab.active').classList.remove('active');
                    tab.classList.add('active');
                    this.currentSource = tab.dataset.source;
                });
            });

            this.form.addEventListener('submit', (e) => {
                e.preventDefault();
                const query = this.queryInput.value;
                if (!query) return;
                this.resultsContainer.innerHTML = '<p>Searching...</p>';
                socket.emit('search-modpacks', { source: this.currentSource, query });
            });

            socket.on('modpack-search-results', ({ results, error }) => {
                this.renderResults(results, error);
            });
        }

        renderResults(results, error) {
            this.resultsContainer.innerHTML = '';
            if (error) {
                this.resultsContainer.innerHTML = `<p class="error">${error}</p>`;
                return;
            }
            if (!results || results.length === 0) {
                this.resultsContainer.innerHTML = '<p>No results found.</p>';
                return;
            }

            results.forEach(pack => {
                const card = document.createElement('div');
                card.className = 'modpack-card';
                card.dataset.source = pack.source;
                card.innerHTML = `
                    <div class="modpack-header">
                        <img src="${pack.icon_url}" alt="${pack.title}" class="modpack-icon" onerror="this.style.display='none'">
                        <div>
                            <div class="modpack-title">${pack.title}</div>
                            <div class="modpack-author">by ${pack.author}</div>
                        </div>
                    </div>
                    <p class="modpack-description">${pack.description}</p>
                    <button class="btn install-btn" data-source="${pack.source}">Install</button>
                `;
                card.querySelector('.install-btn').addEventListener('click', () => this.installModpack(pack));
                this.resultsContainer.appendChild(card);
            });
        }
        
        installModpack(pack) {
            const serverName = prompt(`Enter a name for the '${pack.title}' server:`, `${pack.title.replace(/[^a-zA-Z0-9]/g, '')}`);
            if (!serverName) return;
            const ram = prompt("Enter RAM amount in GB for this modpack:", "4");
            if (!ram) return;

            socket.emit('create-modpack-server', {
                serverName,
                projectId: pack.id,
                source: pack.source,
                ram
            });
        }
    }


    // Define all custom elements
    customElements.define('side-bar', SideBar);
    customElements.define('server-controls', ServerControls);
    customElements.define('server-list', ServerList);
    customElements.define('create-server-form', CreateServerForm);
    customElements.define('server-logs', ServerLogs);
    customElements.define('modpack-installer', ModpackInstaller);

    // Main navigation logic
    const mainContent = document.querySelector('.main-content');
    const sections = {
        '#servers': mainContent.querySelector('server-list'),
        '#create': mainContent.querySelector('create-server-form'),
        '#modpacks': mainContent.querySelector('modpack-installer'),
        '#logs': mainContent.querySelector('server-logs'),
    };
    
    // Show servers by default, hide others
    Object.values(sections).forEach(s => s.style.display = 'none');
    sections['#servers'].style.display = 'block';

    document.body.addEventListener('navigate', (e) => {
        const { href } = e.detail;
        Object.values(sections).forEach(section => {
            section.style.display = 'none';
        });

        const activeSection = sections[href];
        if (activeSection) {
            activeSection.style.display = 'block';
        } else if (href === '#servers') {
             sections['#servers'].style.display = 'block';
        }
    });
});
