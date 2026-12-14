# Hummingbird - Smallest AI IDE Possible
### Master Specification Document: PRD, Implementation Guide, & Dev Task List

## 1. Product Requirement Document (PRD)

### 1.1 Project Vision & Core Strategy
**Hummingbird** is a 100% serverless, zero-infrastructure, ephemeral browser-based IDE and AI agent harness. It operates via a single browser bookmarklet that spawns a completely isolated, volatile environment.

The application targets full data ephemerality: it leaves zero tracking footprint (no cookies, no local storage database, no caching) on the host machine. The moment the browser tab is closed, the environment completely vaporizes from system RAM. Persistence, code transfer, and deployment are achieved by compiling application states into smart, self-contained, single-file HTML outputs or self-bootstrapping workspace structures.

### 1.2 User Personas & Use Cases
*   **The Ephemeral Developer:** A programmer who needs to quickly draft, test, or prototype an application feature in an isolated sandbox environment without creating local directories or configuration files.
*   **The Secure AI Prototyper:** A user executing LLM agent code generations using private keys, requiring guarantees that their API tokens never rest on a physical hard drive, Chrome sync cloud, or persistent application state.
*   **The Portable Component Builder:** A front-end engineer building web components or SPAs who wants an automated way to combine an HTML document, its styles, and scripts into a single, instantly deployment-ready download.

### 1.3 Feature Specifications

#### 1.3.1 Volatile Virtual File System (VFS)
*   **Flat Virtual Storage:** An in-memory text file tree mapping virtual paths directly to string contents.
*   **Basic CRUD Operations:** Real-time file creation, renaming, and removal directly from the workspace sidebar.
*   **Native Folder Uploads:** Supports drag-and-drop or folder selection using the HTML5 `<input type="file" webkitdirectory>` API. The system natively reads relative paths and populates the flat VFS.

#### 1.3.2 Interactive Code Workspace
*   **Text Editor Interface:** A lightweight, high-performance `<textarea>` editor with active line numbering mapped dynamically to code block rows via a synchronized gutter.
*   **Smart Keystroke Handling:** Intercepts `Tab` inside the editor, inserting 4 space characters instead of shifting focus.
*   **Zero-Dependency Styling:** All UI elements are styled using custom vanilla CSS built directly into the file. No external CSS frameworks (like Tailwind) are permitted.

#### 1.3.3 Dual-Engine Inference Routing
*   **Cloud Routing (OpenRouter):** High-tier reasoning models utilizing a user-provided, in-memory API key.
*   **Local Routing (Ollama):** Completely private, zero-cost, offline models running on `http://localhost:11434`.

#### 1.3.4 Context-Aware Autocomplete & @ Mentions
*   **Triggered Dropdown:** Entering `@` inside the prompt input displays a popover menu of all files currently in the VFS.
*   **Context Inlining:** Selecting a file injects its path token (e.g., `@src/app.js`) into the input field. The parser replaces the token with the file's raw markdown-fenced content prior to API transmission.

#### 1.3.5 Autonomous Workspace Mutation
*   **Pattern Parser:** Scans streaming or final LLM responses for custom file-action notation (` ```write:path/to/file.ext `).
*   **Direct Side-Effects:** Automatically writes, updates, or creates target files in the VFS based on parsed markdown blocks without needing manual copy-pasting.

#### 1.3.6 Single-File HTML Compilation & Bundling
*   **VFS Bundling Engine:** Scans the root `index.html` file inside the VFS for relative stylesheet links and script tags.
*   **In-Memory Replacement:** Replaces those nodes with inline `<style>` and `<script>` elements containing the raw matching contents of the VFS files, compiling the entire project into a single runnable HTML download.

#### 1.3.7 Self-Bootstrapping IDE Clones
*   **Self-Hosting Exporter:** Generates a complete copy of the IDE's own HTML source code, embeds active VFS files and chat history into a hidden JSON bootloader element, and downloads it.
*   **Zero-Setup Restore:** Double-clicking this cloned offline HTML file boots the user straight back into their custom Hummingbird workspace with all files and conversations fully restored.

### 1.4 Technical Bounds & Constraints
*   **Strict CSP Bypass Execution:** The bookmarklet launcher must clear the DOM and inject a full-screen `data:text/html` iframe to create a CSP-free `null` origin sandbox.
*   **Zero External Dependencies:** No external bundling libraries, no external font files, and no CSS frameworks. 100% vanilla JS and CSS. All code lives inside one file.
*   **Memory-Only State:** Persistent storage APIs (`localStorage`, `IndexedDB`) are strictly forbidden. 

---

## 2. Architecture & Implementation Guide

### 2.1 Virtual File System (VFS) Data Structure
```javascript
let vfs = {
  "index.html": "<!DOCTYPE html>\n<html>...",
  "src/app.js": "console.log('App Booted!');",
  "styles/global.css": "body { background: #121212; }"
};
```

### 2.2 Bookmarklet Launcher & CSP Bypass
To circumvent host-website Content Security Policies (CSP) that would block API calls, the bookmarklet uses the following structure:
```javascript
javascript:(function(){
  const payload = `<!DOCTYPE html><html><head><style>/* Vanilla CSS */</style></head><body>/* UI & JS */</body></html>`;
  document.body.innerHTML = '';
  document.head.innerHTML = '';
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;border:none;z-index:999999;';
  iframe.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(payload);
  document.body.appendChild(iframe);
})();
```

### 2.3 Navigating the Browser Security Sandbox
Because the IDE runs inside a `data:` URI, its origin is strictly `null`. 
*   **OpenRouter:** Handled via permissive CORS (`Access-Control-Allow-Origin: *`).
*   **Ollama:** Handled by enforcing the user to launch the daemon with wildcard origins (`OLLAMA_ORIGINS="*"`).

### 2.4 Autonomous Workspace Agent Actions
System prompt directive enforces explicit write commands:
> *"If you need to create, update, or overwrite code assets within the Virtual File System, you must wrap the target code inside an explicit write command block formatted exactly as follows: ```write:path/to/file.ext\n[code]\n```"*

```javascript
function applyAgentFileWrites(llmResponseText) {
  const blockRegex = /```write:([^\n]+)\n([\s\S]*?)```/g;
  let match;
  while ((match = blockRegex.exec(llmResponseText)) !== null) {
    vfs[match[1].trim()] = match[2];
  }
}
```

---

## 3. Developer Task List

### Phase 1: Core Layout & Window Bootstrapping
*   [ ] **Task 1.1:** Build the vanilla CSS architecture (CSS Variables for dark theme, flexbox layouts for Sidebar, Editor, and Chat).
*   [ ] **Task 1.2:** Write the development version of the single-file HTML structure (UI components).
*   [ ] **Task 1.3:** Create the compiler script/logic to convert the finished HTML file into the `javascript:(function(){...})()` CSP-bypassing iframe bookmarklet.

### Phase 2: In-Memory VFS Development
*   [ ] **Task 2.1:** Code the global `vfs` storage object initialized with template files.
*   [ ] **Task 2.2:** Build the dynamic file-tree sidebar renderer.
*   [ ] **Task 2.3:** Implement sidebar CRUD controllers (create, rename, delete).
*   [ ] **Task 2.4:** Implement the `<input type="file" webkitdirectory multiple>` handler to loop through native relative file paths and map them to the VFS.

### Phase 3: The Text Editor Component
*   [ ] **Task 3.1:** Setup the editable `<textarea>` node and bind its value to the active VFS file path.
*   [ ] **Task 3.2:** Write the high-performance line count and scrolling sync function for the editor gutter.
*   [ ] **Task 3.3:** Intercept keydown actions to capture `Tab` characters, converting them to 4 spaces natively.
*   [ ] **Task 3.4:** Create UI state flags (Synced, Unsaved Changes).

### Phase 4: Inference Connectivity & Autocomplete Logic
*   [ ] **Task 4.1:** Build API configuration UI (Model selection, Token inputs, Local vs Cloud toggles).
*   [ ] **Task 4.2:** Implement the `fetch` pipeline for both OpenRouter and Ollama, utilizing a streaming response parser.
*   [ ] **Task 4.3:** Build the `@` mention context tracker connected to an absolute-positioned autocomplete popover menu above the chat input.
*   [ ] **Task 4.4:** Implement the regex parser that scans LLM response streams for ```write:path``` blocks and triggers VFS mutation.

### Phase 5: Export & Bundling Engines
*   [ ] **Task 5.1:** Build the `index.html` VFS parser to bundle `<link>` and `<script>` tags into a single static file download blob.
*   [ ] **Task 5.2:** Build the Self-Hosting Exporter that clones the IDE DOM, injects current VFS/chat state into a JSON bootloader tag, and triggers a `.html` file download.

*** 
