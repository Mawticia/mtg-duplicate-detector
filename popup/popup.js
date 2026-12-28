
import {
    saveCollection,
    getCollection
} from "./database.js";

let collection = [];
let moxfieldCollectionId = null;

const MOXFIELD_PAGE_SIZE = 25;

// Extract and validate a collection ID from a Moxfield URL
function extractCollectionId(input) {
    try {
        const url = new URL(input.trim());

        if (
            url.hostname !== "moxfield.com" &&
            url.hostname !== "www.moxfield.com"
        ) {
            return null;
        }

        const match = url.pathname.match(/^\/collection\/([^/]+)/);

        return match ? match[1] : null;

    } catch {
        return null;
    }
}

// Fetch all pages from Moxfield
async function fetchMoxfieldCollection() {
    const allCards = [];
    let pageNumber = 1;

    while (true) {
        const url =
            `https://api2.moxfield.com/v1/collections/search/${moxfieldCollectionId}` +
            `?pageNumber=${pageNumber}&pageSize=${MOXFIELD_PAGE_SIZE}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Moxfield error: ${response.status}`);
        }

        const page = await response.json();

        if (!Array.isArray(page.data)) {
            throw new Error("Unexpected Moxfield response format.");
        }

        allCards.push(...page.data);

        console.log(
            `Moxfield page ${pageNumber}: ${page.data.length} entries`
        );

        if (page.data.length < MOXFIELD_PAGE_SIZE) {
            break;
        }

        pageNumber++;
    }

    return allCards;
}


// Update the card count
function updateCollectionDisplay() {
    const totalCards = collection.reduce(
        (total, entry) => total + entry.quantity,
        0
    );

    document.getElementById("collection-count").textContent =
        `Collection: ${totalCards} cards`;
}

// Update the last sync date
function updateLastSync(timestamp) {
    const formattedDate = new Date(timestamp).toLocaleString();

    document.getElementById("last-sync").textContent =
        `Last synced: ${formattedDate}`;
}

// Sync the connected collection
async function syncCollection() {
    const status = document.getElementById("status");
    const syncButton = document.getElementById("sync-button");

    if (!moxfieldCollectionId) {
        status.textContent = "Connect a Moxfield collection first.";
        return false;
    }

    syncButton.disabled = true;
    syncButton.textContent = "Syncing...";

    try {
        status.textContent = "Fetching Moxfield collection...";

        const latestCollection = await fetchMoxfieldCollection();

        if (latestCollection.length === 0) {
            throw new Error("Moxfield returned an empty collection.");
        }

        await saveCollection(latestCollection);

        collection = latestCollection;

        const syncTime = Date.now();

        await chrome.storage.local.set({
            lastSync: syncTime,
            moxfieldCollectionId: moxfieldCollectionId
        });

        updateCollectionDisplay();
        updateLastSync(syncTime);

        status.textContent = "Collection synced successfully.";

        console.log("Collection sync complete:", collection.length);

        return true;

    } catch (error) {
        status.textContent =
            "Sync failed. Check the collection URL and try again.";

        console.error("Collection sync failed:", error);

        return false;

    } finally {
        syncButton.disabled = false;
        syncButton.textContent = "Sync Collection";
    }
}

// Connect a Moxfield collection
async function connectCollection() {
    const input = document.getElementById("collection-url");
    const connectionStatus = document.getElementById("connection-status");

    const collectionId = extractCollectionId(input.value);

    if (!collectionId) {
        connectionStatus.textContent =
            "Invalid URL. Enter a public Moxfield collection URL.";

        return;
    }

    moxfieldCollectionId = collectionId;

    connectionStatus.textContent = "Connecting to Moxfield...";

    const success = await syncCollection();

    if (success) {
        connectionStatus.textContent = "Moxfield collection connected.";
    } else {
        connectionStatus.textContent =
            "Connection failed. Check that the collection is public.";
    }
}

// Load the saved collection and connection
async function loadCollection() {
    const status = document.getElementById("status");

    try {
        const storedData = await chrome.storage.local.get([
            "moxfieldCollectionId",
            "lastSync"
        ]);

        moxfieldCollectionId = storedData.moxfieldCollectionId || null;

        if (!moxfieldCollectionId) {
            status.textContent = "Connect your Moxfield collection to begin.";
            return;
        }

        document.getElementById("connection-status").textContent =
            "Moxfield collection connected.";

        collection = await getCollection();

        if (collection.length === 0) {
            await syncCollection();
            return;
        }

        updateCollectionDisplay();

        if (storedData.lastSync) {
            updateLastSync(storedData.lastSync);
        }

        status.textContent = "Collection loaded.";

    } catch (error) {
        status.textContent = "Error loading collection.";
        console.error(error);
    }
}

// Button events
document
    .getElementById("connect-button")
    .addEventListener("click", connectCollection);

document
    .getElementById("sync-button")
    .addEventListener("click", syncCollection);

loadCollection();
