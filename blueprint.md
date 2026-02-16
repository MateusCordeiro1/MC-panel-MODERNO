# Minecraft Server Control Panel - Blueprint

## 1. Overview

This project is a web-based control panel for creating, managing, and interacting with Minecraft servers. It provides a user-friendly interface to control the server lifecycle (start, stop, restart), create new servers of different types (Paper, Purpur, Fabric, etc.), manage server files, and install plugins and modpacks.

## 2. Core Features

- **Multi-Server Management**: The panel supports creating and managing multiple, isolated server instances.
- **Server Creation Wizard**: An intuitive form to create new servers, allowing users to choose the server type (e.g., Paper, Purpur, Fabric), version, and allocate RAM.
- **Plugin Manager**: Allows users to search for and install Spigot/Paper plugins directly from the Spiget API.
- **Lifecycle Control**: Easy-to-use buttons to start, stop, and restart the selected server.
- **Live Console**: A real-time terminal view of the server console, allowing users to monitor output and send commands.
- **File Manager**: A complete file explorer and editor integrated into the panel. Users can browse, edit, rename, and delete server files.
- **Reliable Version Fetching**: The panel uses official APIs to fetch server versions and employs a robust, static list for Spigot to ensure reliability.
- **Intelligent JDK Management**: Automatically selects and uses the correct Java Development Kit (JDK 8, 17, or 21) based on the requirements of the chosen Minecraft version.

## 3. Design and UI/UX

- **Modern Aesthetic**: The UI is built with a clean, dark-themed design that is both professional and easy on the eyes.
- **Responsive Layout**: The interface is designed to be responsive and functional on various screen sizes.
- **Intuitive Navigation**: A clear sidebar allows users to switch between the main sections: Servers, Create Server, Console, File Manager, and Plugins.
- **Status Indicators**: Visual cues, such as status dots and disabled buttons, provide immediate feedback on the server's state.
- **Interactive Components**: The panel uses modern web components, including dropdowns, buttons, and a dynamic file browser, to create a rich user experience.

## 4. Technical Stack

- **Backend**: Node.js with Express.js for the web server and Socket.IO for real-time, bidirectional communication.
- **Frontend**: Lightweight and fast HTML5, CSS3, and modern JavaScript (ES6+).
- **Server Provisioning**: Automates server setup, including downloading JARs, running installers (Forge, Fabric), and generating necessary files (`eula.txt`, startup scripts).
- **Process Management**: Uses Node.js `child_process` to manage Minecraft server processes.
- **Environment**: Leverages `nix-shell` within the Firebase Studio environment to provide the correct Java versions on demand.

## 5. Current Task: Implement Modpack Manager

- **Objective**: Add a feature to allow users to search for and install modpacks from CurseForge and Modrinth.
- **Plan**:
    1.  **Update UI for Modpacks**:
        -   Add a "Modpacks" button to the main navigation sidebar.
        -   Create a new section for modpack management.
        -   This section will include tabs to switch between Modrinth and CurseForge, a search bar, and a results display area.
    2.  **Implement Backend Logic (server.js)**:
        -   **Modrinth**:
            -   Create a socket event `search-modpacks-modrinth` to search for modpacks using the official Modrinth API.
            -   Create a socket event `install-modpack-modrinth`. This process will:
                1.  Create a new server directory.
                2.  Download the specified modpack `.mrpack` file.
                3.  Unzip the `.mrpack` file.
                4.  Parse the `modrinth.index.json` manifest.
                5.  Download all mod and resource files listed in the manifest into the correct server subdirectories (`mods`, `resourcepacks`, etc.).
                6.  Determine the required mod loader (Fabric/Forge) and Minecraft version from the manifest.
                7.  Install the correct server-side mod loader.
                8.  Generate the `eula.txt` and the final `start.sh` script.
        -   **CurseForge**:
            -   **Limitation**: The CurseForge API requires an API key, which is not currently available.
            -   The UI for CurseForge will be implemented.
            -   The backend will have placeholder functions that emit a message indicating that an API key is required. The full implementation will be deferred.
    3.  **Implement Frontend Logic (script.js)**:
        -   Add event listeners for the new UI elements (nav button, search, tabs).
        -   Emit the correct search events to the backend based on the active tab.
        -   Render the search results returned from the backend.
        -   Handle the "Install" button click, which will prompt the user for a server name and then trigger the installation event on the backend, showing progress in the creation log.
