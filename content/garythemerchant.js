
console.log("MTG Duplicate Detector: Gary the Merchant detected.");

function normaliseCardName(name) {
    return name
        .toLowerCase()
        .replace(/\s*\([^)]*\)/g, "")
        .replace(/[^a-z0-9]/g, "")
        .trim();
}

function checkGaryCards(collection) {
    const cardEntries = document.querySelectorAll(".card-entry");

    console.log("Gary product listings found:", cardEntries.length);

    cardEntries.forEach(cardEntry => {
        const nameElement = cardEntry.querySelector(".card-name");

        if (!nameElement || cardEntry.dataset.mtgChecked === "true") {
            return;
        }

        const cardName = nameElement.innerText.trim();

        const ownedCard = collection.find(entry =>
            normaliseCardName(entry.card?.name || "") ===
            normaliseCardName(cardName)
        );

        cardEntry.dataset.mtgChecked = "true";

        console.log({
            card: cardName,
            alreadyOwned: Boolean(ownedCard)
        });

        if (!ownedCard) {
            return;
        }

        const warning = document.createElement("div");

        warning.className = "mtg-duplicate-warning";
        warning.textContent = "Already in your collection";

        warning.style.cssText = `
            display: block;
            background: #a83232;
            color: white;
            padding: 8px;
            margin: 8px 0;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
            text-align: center;
        `;

        nameElement.insertAdjacentElement("afterend", warning);

        console.log("Duplicate warning added:", cardName);
    });
}

async function initialiseGaryDetector() {
    try {
        const result = await chrome.storage.local.get("collection");
        const collection = result.collection || [];

        console.log("Cards in local collection:", collection.length);

        checkGaryCards(collection);

        const observer = new MutationObserver(() => {
            checkGaryCards(collection);
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

    } catch (error) {
        console.error("Gary detector failed:", error);
    }
}

initialiseGaryDetector();
