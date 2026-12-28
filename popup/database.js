
export async function saveCollection(collection) {
    await chrome.storage.local.set({
        collection: collection
    });
}

export async function getCollection() {
    const result = await chrome.storage.local.get("collection");

    return result.collection || [];
}

export async function clearCollection() {
    await chrome.storage.local.remove("collection");
}
