document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    // --- Page Sections & Navigation ---
    const sections = ['servers', 'create', 'plugins', 'modpacks', 'files', 'logs'];
    const navLinks = document.querySelectorAll('nav a');
    const serverList = document.getElementById('server-list');
    const createForm = document.getElementById('create-form');
    const creationStatus = document.getElementById('creation-status');
    const terminalOutput = document.getElementById('terminal-output');
    const terminalCommand = document.getElementById('terminal-command');
    
    let activeServer = null;

    function showSection(sectionId) {
        sections.forEach(id => {
            const section = document.getElementById(id);
            if (section) section.style.display = id === sectionId ? 'block' : 'none';
        });
        navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${sectionId}`);
        });

        if (sectionId === 'servers') socket.emit('get-existing-servers');
        if (sectionId === 'files' && activeServer) socket.emit('list-files', { serverName: activeServer, subDir: '' });
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showSection(e.target.getAttribute('href').substring(1));
        });
    });

    // --- Server List & Management ---
    function updateActiveServerStatus() {
        document.querySelectorAll('#server-list li span').forEach(span => {
            span.classList.remove('active-server-indicator');
            if (span.textContent === activeServer) span.classList.add('active-server-indicator');
        });
        document.getElementById('current-running-server').textContent = activeServer ? `Running: ${activeServer}`: 'No server running';
        document.getElementById('file-manager-server-name').textContent = activeServer || 'No Server Selected';
    }

    socket.on('existing-servers', ({ servers, activeServer: currentActive }) => {
        serverList.innerHTML = '';
        if (servers.length === 0) {
            serverList.innerHTML = '<p>No servers found. Create one to get started!</p>';
            return;
        }
        servers.forEach(serverName => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span>${serverName}</span>
                <div class="server-actions">
                    <button class="start-server" data-server="${serverName}" ${currentActive ? 'disabled' : ''}>Start</button>
                    <button class="stop-server" data-server="${serverName}" ${currentActive !== serverName ? 'disabled' : ''}>Stop</button>
                    <button class="manage-server" data-server="${serverName}">Manage</button>
                    <button class="delete-server" data-server="${serverName}" ${currentActive ? 'disabled' : ''}>Delete</button>
                </div>
            `;
            serverList.appendChild(li);
        });
        activeServer = currentActive;
        updateActiveServerStatus();
    });

    serverList.addEventListener('click', (e) => {
        const serverName = e.target.dataset.server;
        if (!serverName) return;

        if (e.target.classList.contains('start-server')) {
            socket.emit('start-script', { serverDir: serverName });
            showSection('logs');
        } else if (e.target.classList.contains('stop-server')) {
            socket.emit('stop-script');
        } else if (e.target.classList.contains('delete-server')) {
            if (confirm(`Are you sure you want to delete '${serverName}'?`)) socket.emit('delete-server', serverName);
        } else if (e.target.classList.contains('manage-server')){
            activeServer = serverName;
            updateActiveServerStatus();
            showSection('files');
        }
    });

    // --- Generic Server Creation ---
    document.getElementById('server-type').addEventListener('change', (e) => {
        const serverType = e.target.value;
        const versionSelect = document.getElementById('version-name');
        versionSelect.innerHTML = '<option value="">Loading...</option>';
        if (serverType) socket.emit('get-versions-for-type', serverType);
    });

    socket.on('version-list', ({ type, versions }) => {
        if (type !== document.getElementById('server-type').value) return;
        const versionSelect = document.getElementById('version-name');
        versionSelect.innerHTML = '';
        versions.forEach(version => {
            const option = document.createElement('option');
            option.value = typeof version === 'object' ? version.value : version;
            option.textContent = typeof version === 'object' ? version.text : version;
            versionSelect.appendChild(option);
        });
    });

    createForm.addEventListener('submit', (e) => {
        e.preventDefault();
        creationStatus.textContent = '';
        showSection('logs');
        socket.emit('create-generic-server', {
            serverName: document.getElementById('server-name').value,
            versionName: document.getElementById('version-name').value,
            serverType: document.getElementById('server-type').value,
            ram: document.getElementById('ram-amount').value
        });
    });

    // --- MODPACKS ---
    const modpackSearchResults = document.getElementById('modpack-search-results');

    document.getElementById('modpack-search-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const query = document.getElementById('modpack-search-query').value;
        const source = document.querySelector('.modpack-tab.active').dataset.source;
        modpackSearchResults.innerHTML = '<p>Searching...</p>';
        socket.emit('search-modpacks', { source, query });
    });

    document.querySelectorAll('.modpack-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            document.querySelectorAll('.modpack-tab').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            modpackSearchResults.innerHTML = '';
        });
    });

    socket.on('modpack-search-results', ({ results, error }) => {
        modpackSearchResults.innerHTML = '';
        if (error) {
            modpackSearchResults.innerHTML = `<p class="error">${error}</p>`;
            return;
        }
        if (!results || results.length === 0) {
            modpackSearchResults.innerHTML = '<p>No modpacks found.</p>';
            return;
        }
        results.forEach(pack => {
            const div = document.createElement('div');
            div.className = 'search-result-item';
            div.innerHTML = `
                <img src="${pack.icon_url || 'style/default-icon.png'}" alt="Modpack icon">
                <div class="result-details">
                    <h3>${pack.title}</h3>
                    <p>by ${pack.author || 'Unknown'} | ${(pack.downloads || 0).toLocaleString()} downloads</p>
                    <p>${pack.description || 'No description available.'}</p>
                </div>
                <button class="install-modpack" data-project-id="${pack.id}" data-source="${pack.source}">Install</button>
            `;
            modpackSearchResults.appendChild(div);
        });
    });

    modpackSearchResults.addEventListener('click', (e) => {
        if (e.target.classList.contains('install-modpack')) {
            const button = e.target;
            const projectId = button.dataset.projectId;
            const source = button.dataset.source;

            if (!source || source === 'undefined') {
                alert('CLIENT-SIDE ERROR: Modpack source is missing! Cannot install. Please try searching again.');
                return;
            }

            const ram = prompt("Enter RAM for the server in GB (e.g., 4):", "4");
            if (!ram) return;
            const serverName = prompt(`Enter a name for this modpack server:`);
            if (!serverName) return;
            
            creationStatus.textContent = '';
            showSection('logs');
            socket.emit('create-modpack-server', { 
                serverName, 
                projectId, 
                source, 
                ram 
            });
        }
    });

    // --- Logs & Terminals ---
    socket.on('creation-status', msg => {
        creationStatus.textContent += msg;
        creationStatus.scrollTop = creationStatus.scrollHeight;
    });

    socket.on('terminal-output', (data) => {
        terminalOutput.textContent += data;
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
    });
    
    socket.on('script-started', (serverDir) => {
        activeServer = serverDir;
        updateActiveServerStatus();
        socket.emit('get-existing-servers');
    });
    
    socket.on('script-stopped', () => {
        activeServer = null;
        terminalOutput.textContent = '\n--- SERVER STOPPED ---\n';
        updateActiveServerStatus();
        socket.emit('get-existing-servers');
    });

    terminalCommand.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            socket.emit('terminal-command', terminalCommand.value);
            terminalCommand.value = '';
        }
    });

    // --- Initial Load ---
    showSection('servers');
});
